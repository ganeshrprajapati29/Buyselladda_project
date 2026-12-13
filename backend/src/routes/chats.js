const router = require('express').Router();
const { Conversation, Message, Ad } = require('../models');
const { protect } = require('../middleware/auth');
const { HttpError } = require('../utils/http');
const { emitToUser, isOnline } = require('../utils/socket');
const notify = require('../utils/notify');

router.use(protect);

function roleOf(conv, userId) {
  if (String(conv.buyer._id || conv.buyer) === String(userId)) return 'buyer';
  if (String(conv.seller._id || conv.seller) === String(userId)) return 'seller';
  return null;
}

async function loadConv(req) {
  const conv = await Conversation.findById(req.params.id)
    .populate('ad', 'title price images status seller')
    .populate('buyer', 'name avatar lastSeen')
    .populate('seller', 'name avatar lastSeen');
  if (!conv) throw new HttpError(404, 'Chat not found');
  if (!roleOf(conv, req.user._id)) throw new HttpError(403, 'Not your chat');
  return conv;
}

function shape(conv, userId) {
  const o = conv.toObject ? conv.toObject() : conv;
  const role = roleOf(o, userId);
  const other = role === 'buyer' ? o.seller : o.buyer;
  return { ...o, role, other: other ? { ...other, online: isOnline(other._id) } : null, unreadCount: o.unread?.[role] || 0 };
}

router.get('/', async (req, res) => {
  const filter = { $or: [{ buyer: req.user._id }, { seller: req.user._id }], deletedFor: { $ne: req.user._id } };
  if (req.query.box === 'buying') filter.$or = [{ buyer: req.user._id }];
  if (req.query.box === 'selling') filter.$or = [{ seller: req.user._id }];
  const convs = await Conversation.find(filter).sort({ lastMessageAt: -1 })
    .populate('ad', 'title price images status')
    .populate('buyer', 'name avatar lastSeen')
    .populate('seller', 'name avatar lastSeen');
  res.json({ conversations: convs.map((c) => shape(c, req.user._id)) });
});

router.get('/unread-count', async (req, res) => {
  const [b, s] = await Promise.all([
    Conversation.aggregate([{ $match: { buyer: req.user._id } }, { $group: { _id: null, n: { $sum: '$unread.buyer' } } }]),
    Conversation.aggregate([{ $match: { seller: req.user._id } }, { $group: { _id: null, n: { $sum: '$unread.seller' } } }]),
  ]);
  res.json({ count: (b[0]?.n || 0) + (s[0]?.n || 0) });
});

// Start (or reopen) a chat with the seller of an ad
router.post('/', async (req, res) => {
  const ad = await Ad.findById(req.body?.adId);
  if (!ad) throw new HttpError(404, 'Ad not found');
  if (String(ad.seller) === String(req.user._id)) throw new HttpError(400, 'This is your own ad');
  const seller = await require('../models').User.findById(ad.seller).select('blockedUsers');
  if (seller?.blockedUsers?.some((b) => String(b) === String(req.user._id))) throw new HttpError(403, 'You cannot message this seller');
  if (req.user.blockedUsers?.some((b) => String(b) === String(ad.seller))) throw new HttpError(403, 'You have blocked this seller. Unblock to chat.');
  let conv = await Conversation.findOne({ ad: ad._id, buyer: req.user._id });
  if (!conv) {
    conv = await Conversation.create({ ad: ad._id, buyer: req.user._id, seller: ad.seller });
    await Ad.updateOne({ _id: ad._id }, { $inc: { chatCount: 1 } });
  }
  else if (conv.deletedFor.length) {
    conv.deletedFor = [];
    await conv.save();
  }
  req.params.id = conv._id;
  const full = await loadConv(req);
  res.status(201).json({ conversation: shape(full, req.user._id) });
});

router.get('/:id', async (req, res) => {
  const conv = await loadConv(req);
  res.json({ conversation: shape(conv, req.user._id) });
});

router.get('/:id/messages', async (req, res) => {
  const conv = await loadConv(req);
  const role = roleOf(conv, req.user._id);
  const before = req.query.before ? new Date(req.query.before) : null;
  const q = { conversation: conv._id, ...(before ? { createdAt: { $lt: before } } : {}) };
  const messages = (await Message.find(q).sort({ createdAt: -1 }).limit(50).lean()).reverse();

  if (conv.unread[role] > 0) {
    conv.unread[role] = 0;
    await conv.save();
  }
  const now = new Date();
  const upd = await Message.updateMany({ conversation: conv._id, sender: { $ne: req.user._id }, readAt: null }, { readAt: now });
  if (upd.modifiedCount) {
    const other = role === 'buyer' ? conv.seller._id : conv.buyer._id;
    emitToUser(other, 'message:read', { conversationId: conv._id, readAt: now });
  }
  res.json({ messages });
});

router.post('/:id/messages', async (req, res) => {
  const conv = await loadConv(req);
  const role = roleOf(conv, req.user._id);
  const { type = 'text', text = '', offerAmount, image } = req.body || {};
  if (!['text', 'offer', 'image'].includes(type)) throw new HttpError(400, 'Invalid message type');
  if (type === 'text' && !String(text).trim()) throw new HttpError(400, 'Message cannot be empty');
  if (type === 'offer' && !(Number(offerAmount) > 0)) throw new HttpError(400, 'Enter a valid offer amount');
  if (type === 'image' && !image) throw new HttpError(400, 'Image is required');

  const otherR = role === 'buyer' ? 'seller' : 'buyer';
  const otherUser = await require('../models').User.findById(conv[otherR]._id).select('blockedUsers');
  if (otherUser?.blockedUsers?.some((b) => String(b) === String(req.user._id)) || req.user.blockedUsers?.some((b) => String(b) === String(conv[otherR]._id))) {
    throw new HttpError(403, 'Messaging is blocked between you and this user');
  }
  const msg = await Message.create({
    conversation: conv._id, sender: req.user._id, type,
    text: String(text).trim().slice(0, 2000),
    offerAmount: type === 'offer' ? Number(offerAmount) : null,
    image: type === 'image' ? String(image) : '',
  });

  const otherRole = role === 'buyer' ? 'seller' : 'buyer';
  const otherId = conv[otherRole]._id;
  const preview = type === 'offer' ? `Offer: ₹${Number(offerAmount).toLocaleString('en-IN')}` : type === 'image' ? '📷 Photo' : msg.text;
  await Conversation.updateOne(
    { _id: conv._id },
    { lastMessage: preview.slice(0, 120), lastMessageAt: msg.createdAt, $inc: { [`unread.${otherRole}`]: 1 }, deletedFor: [] }
  );

  emitToUser(otherId, 'message:new', { conversationId: conv._id, message: msg });
  emitToUser(req.user._id, 'message:new', { conversationId: conv._id, message: msg });
  if (!isOnline(otherId)) notify(otherId, `New message from ${req.user.name}`, preview, `/chat/${conv._id}`, { email: { event: 'chat', subject: `New message about ${conv.ad?.title || 'your ad'}`, html: `<p><b>${req.user.name}</b> sent you a message:</p><p style="background:#f1f5f9;padding:10px 14px;border-radius:10px">${String(preview).replace(/</g, '&lt;')}</p>`, cta: { href: `/chat/${conv._id}`, label: 'Reply now' } } });
  res.status(201).json({ message: msg });
});

router.delete('/:id', async (req, res) => {
  const conv = await loadConv(req);
  await Conversation.updateOne({ _id: conv._id }, { $addToSet: { deletedFor: req.user._id } });
  res.json({ message: 'Chat deleted' });
});

module.exports = router;
