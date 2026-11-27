import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Check, CheckCheck, ImagePlus, IndianRupee, MessageCircle, Send, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { uploadImages } from '../lib/api';
import { formatPrice, imgFallback, imgUrl, timeAgo } from '../lib/format';
import { getSocket } from '../lib/socket';
import { useAuth } from '../context/AuthContext';
import { Avatar, Empty, Spinner } from '../components/ui';

const BUYER_QUICK = ['Is it available?', 'What is the final price?', 'Where can we meet?', 'Can you share more photos?'];
const SELLER_QUICK = ['Yes, it is available', 'Price is fixed', 'When can you come?', 'Please share your number'];

function ConversationList({ convs, activeId, box, setBox }) {
  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-slate-200 p-4">
        <h1 className="mb-3 text-xl font-black">Inbox</h1>
        <div className="flex gap-2">
          {[['', 'All'], ['buying', 'Buying'], ['selling', 'Selling']].map(([v, l]) => (
            <button key={v} onClick={() => setBox(v)} className={`chip ${box === v ? 'border-brand-900 bg-brand-900 text-white' : ''}`}>{l}</button>
          ))}
        </div>
      </div>
      <div className="flex-1 overflow-y-auto">
        {convs === null ? <div className="flex justify-center p-8"><Spinner /></div> : !convs.length ? (
          <Empty icon={MessageCircle} title="No messages yet" text="Start a conversation by contacting a seller." />
        ) : convs.map((c) => (
          <Link key={c._id} to={`/chat/${c._id}`} className={`flex gap-3 border-b border-slate-100 p-4 hover:bg-slate-50 ${activeId === c._id ? 'bg-brand-50' : ''}`}>
            <div className="relative">
              <img onError={imgFallback} src={imgUrl(c.ad?.images?.[0])} alt="" className="h-14 w-14 rounded-lg object-cover" />
              <Avatar user={c.other} size="h-7 w-7" className="absolute -bottom-1 -right-1 border-2 border-white text-[10px]" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate font-bold">{c.other?.name || 'User'}</span>
                <span className="shrink-0 text-[11px] text-slate-400">{timeAgo(c.lastMessageAt)}</span>
              </div>
              <div className="truncate text-xs text-slate-500">{c.ad?.title || 'Ad removed'}</div>
              <div className="flex items-center justify-between gap-2">
                <span className={`truncate text-sm ${c.unreadCount ? 'font-bold text-slate-900' : 'text-slate-500'}`}>{c.lastMessage || 'Say hello 👋'}</span>
                {c.unreadCount > 0 && <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-accent-500 px-1 text-[10px] font-bold text-white">{c.unreadCount}</span>}
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

function Conversation({ id, onRead, onDeleted }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [conv, setConv] = useState(null);
  const [msgs, setMsgs] = useState(null);
  const [text, setText] = useState('');
  const [offer, setOffer] = useState(false);
  const [amount, setAmount] = useState('');
  const [sending, setSending] = useState(false);
  const [typing, setTyping] = useState(false);
  const bottom = useRef(null);
  const fileRef = useRef(null);
  const typingTimer = useRef(null);
  const lastTypingSent = useRef(0);

  useEffect(() => {
    setConv(null);
    setMsgs(null);
    Promise.all([api.get(`/chats/${id}`), api.get(`/chats/${id}/messages`)])
      .then(([c, m]) => { setConv(c.data.conversation); setMsgs(m.data.messages); onRead?.(id); })
      .catch((e) => { toast.error(e.message); navigate('/chat'); });
  }, [id, navigate, onRead]);

  useEffect(() => {
    const s = getSocket();
    if (!s) return;
    const onMsg = ({ conversationId, message }) => {
      if (conversationId !== id) return;
      setMsgs((m) => (m && !m.some((x) => x._id === message._id) ? [...m, message] : m));
      if (String(message.sender) !== String(user._id)) {
        setTyping(false);
        api.get(`/chats/${id}/messages`).then(() => onRead?.(id)).catch(() => {});
      }
    };
    const onTyping = ({ conversationId }) => {
      if (conversationId !== id) return;
      setTyping(true);
      clearTimeout(typingTimer.current);
      typingTimer.current = setTimeout(() => setTyping(false), 2500);
    };
    const onReadEv = ({ conversationId, readAt }) => {
      if (conversationId === id) setMsgs((m) => m?.map((x) => (String(x.sender) === String(user._id) && !x.readAt ? { ...x, readAt } : x)));
    };
    s.on('message:new', onMsg);
    s.on('typing', onTyping);
    s.on('message:read', onReadEv);
    return () => { s.off('message:new', onMsg); s.off('typing', onTyping); s.off('message:read', onReadEv); };
  }, [id, user._id, onRead]);

  useEffect(() => { bottom.current?.scrollIntoView({ behavior: 'smooth' }); }, [msgs, typing]);

  const send = async (payload) => {
    setSending(true);
    try {
      const { data } = await api.post(`/chats/${id}/messages`, payload);
      setMsgs((m) => (m.some((x) => x._id === data.message._id) ? m : [...m, data.message]));
      return true;
    } catch (e) { toast.error(e.message); return false; } finally { setSending(false); }
  };

  const submit = async (e) => {
    e.preventDefault();
    if (offer) {
      if (!(Number(amount) > 0)) return;
      if (await send({ type: 'offer', offerAmount: Number(amount) })) { setAmount(''); setOffer(false); }
    } else if (text.trim()) {
      const t = text;
      setText('');
      if (!(await send({ type: 'text', text: t }))) setText(t);
    }
  };

  const onType = (v) => {
    setText(v);
    const now = Date.now();
    if (conv && now - lastTypingSent.current > 1500) {
      lastTypingSent.current = now;
      getSocket()?.emit('typing', { conversationId: id, to: conv.other?._id });
    }
  };

  const sendImage = async (files) => {
    if (!files?.length) return;
    setSending(true);
    try {
      const [url] = await uploadImages([files[0]]);
      await send({ type: 'image', image: url });
    } catch (e) { toast.error(e.message); } finally {
      setSending(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const del = async () => {
    if (!window.confirm('Delete this chat?')) return;
    try { await api.delete(`/chats/${id}`); onDeleted?.(id); navigate('/chat'); } catch (e) { toast.error(e.message); }
  };

  if (!conv || !msgs) return <div className="flex h-full items-center justify-center"><Spinner className="h-7 w-7" /></div>;
  const quick = conv.role === 'buyer' ? BUYER_QUICK : SELLER_QUICK;
  const adLive = conv.ad?.status === 'active';

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 border-b border-slate-200 bg-white p-3">
        <Link to="/chat" className="rounded-full p-1.5 hover:bg-slate-100 md:hidden" aria-label="Back"><ArrowLeft className="h-5 w-5" /></Link>
        <Link to={`/profile/${conv.other?._id}`}><Avatar user={conv.other} size="h-10 w-10" /></Link>
        <div className="min-w-0 flex-1">
          <div className="truncate font-bold">{conv.other?.name}</div>
          <div className="text-xs text-slate-500">{typing ? <span className="text-green-600">typing…</span> : conv.other?.online ? <span className="text-green-600">Online</span> : `Last seen ${timeAgo(conv.other?.lastSeen)}`}</div>
        </div>
        <button onClick={del} className="rounded-full p-2 text-slate-500 hover:bg-red-50 hover:text-red-600" aria-label="Delete chat"><Trash2 className="h-5 w-5" /></button>
      </div>
      {conv.ad && (
        <Link to={`/item/${conv.ad._id}`} className="flex items-center gap-3 border-b border-slate-200 bg-slate-50 px-4 py-2">
          <img onError={imgFallback} src={imgUrl(conv.ad.images?.[0])} alt="" className="h-10 w-10 rounded object-cover" />
          <div className="min-w-0 flex-1"><div className="truncate text-sm">{conv.ad.title}</div><div className="text-sm font-bold">{formatPrice(conv.ad.price)}</div></div>
          {!adLive && <span className="rounded bg-slate-200 px-2 py-0.5 text-[10px] font-bold uppercase">{conv.ad.status}</span>}
        </Link>
      )}

      <div className="flex-1 space-y-2 overflow-y-auto bg-[#f2f4f8] p-4">
        {!msgs.length && <p className="py-6 text-center text-sm text-slate-500">Start the conversation. Be polite and never share OTPs or bank details.</p>}
        {msgs.map((m) => {
          const mine = String(m.sender) === String(user._id);
          return (
            <div key={m._id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[78%] rounded-2xl px-3.5 py-2 text-sm shadow-sm ${mine ? 'rounded-br-sm bg-brand-900 text-white' : 'rounded-bl-sm bg-white text-slate-800'}`}>
                {m.type === 'offer' && (
                  <div className="text-center">
                    <div className={`text-[11px] uppercase ${mine ? 'text-slate-300' : 'text-slate-500'}`}>{mine ? 'Your offer' : 'Offer received'}</div>
                    <div className="text-xl font-black">{formatPrice(m.offerAmount)}</div>
                  </div>
                )}
                {m.type === 'image' && <a href={imgUrl(m.image)} target="_blank" rel="noreferrer"><img onError={imgFallback} src={imgUrl(m.image)} alt="" className="max-h-64 rounded-lg" /></a>}
                {m.type === 'text' && <span className="whitespace-pre-wrap break-words">{m.text}</span>}
                <div className={`mt-0.5 flex items-center justify-end gap-1 text-[10px] ${mine ? 'text-slate-300' : 'text-slate-400'}`}>
                  {new Date(m.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                  {mine && (m.readAt ? <CheckCheck className="h-3.5 w-3.5 text-sky-300" /> : <Check className="h-3.5 w-3.5" />)}
                </div>
              </div>
            </div>
          );
        })}
        {typing && <div className="w-16 rounded-2xl bg-white px-3 py-2 text-center text-slate-400 shadow-sm">•••</div>}
        <div ref={bottom} />
      </div>

      <div className="border-t border-slate-200 bg-white">
        {!offer && (
          <div className="flex gap-2 overflow-x-auto px-3 pt-3 scrollbar-none">
            {quick.map((q) => <button key={q} onClick={() => send({ type: 'text', text: q })} disabled={sending} className="chip shrink-0 text-xs">{q}</button>)}
          </div>
        )}
        <form onSubmit={submit} className="flex items-center gap-2 p-3">
          <button type="button" onClick={() => setOffer((o) => !o)} className={`rounded-full p-2.5 ${offer ? 'bg-accent-500 text-white' : 'hover:bg-slate-100'}`} title="Make offer" aria-label="Make offer"><IndianRupee className="h-5 w-5" /></button>
          {!offer && <button type="button" onClick={() => fileRef.current?.click()} className="rounded-full p-2.5 hover:bg-slate-100" aria-label="Send photo"><ImagePlus className="h-5 w-5" /></button>}
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => sendImage(e.target.files)} />
          {offer ? (
            <input autoFocus inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, ''))} className="input flex-1 rounded-full" placeholder={`Your offer (listed at ${formatPrice(conv.ad?.price)})`} />
          ) : (
            <input value={text} onChange={(e) => onType(e.target.value)} maxLength={2000} className="input flex-1 rounded-full" placeholder="Type a message" />
          )}
          <button disabled={sending} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-900 text-white hover:bg-brand-700 disabled:opacity-60" aria-label="Send">
            {sending ? <Spinner /> : <Send className="h-5 w-5" />}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function Chat() {
  const { id } = useParams();
  const { user, refreshCounts } = useAuth();
  const [convs, setConvs] = useState(null);
  const [box, setBox] = useState('');

  const load = useCallback(() => {
    api.get('/chats', { params: box ? { box } : {} }).then(({ data }) => setConvs(data.conversations)).catch(() => setConvs([]));
  }, [box]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    const s = getSocket();
    if (!s) return;
    const onMsg = ({ conversationId, message }) => {
      setConvs((cs) => {
        if (!cs) return cs;
        const c = cs.find((x) => x._id === conversationId);
        if (!c) { load(); return cs; }
        const mine = String(message.sender) === String(user._id);
        const preview = message.type === 'offer' ? `Offer: ${formatPrice(message.offerAmount)}` : message.type === 'image' ? '📷 Photo' : message.text;
        const updated = { ...c, lastMessage: preview, lastMessageAt: message.createdAt, unreadCount: mine || conversationId === id ? c.unreadCount : c.unreadCount + 1 };
        return [updated, ...cs.filter((x) => x._id !== conversationId)];
      });
    };
    s.on('message:new', onMsg);
    return () => s.off('message:new', onMsg);
  }, [id, user._id, load]);

  const onRead = useCallback((cid) => {
    setConvs((cs) => cs?.map((c) => (c._id === cid ? { ...c, unreadCount: 0 } : c)));
    refreshCounts();
  }, [refreshCounts]);

  return (
    <div className="container-x py-4">
      <div className="card flex h-[calc(100vh-150px)] min-h-[480px] overflow-hidden md:h-[calc(100vh-170px)]">
        <div className={`w-full border-r border-slate-200 md:w-96 ${id ? 'hidden md:block' : ''}`}>
          <ConversationList convs={convs} activeId={id} box={box} setBox={setBox} />
        </div>
        <div className={`min-w-0 flex-1 ${id ? '' : 'hidden md:block'}`}>
          {id ? <Conversation id={id} onRead={onRead} onDeleted={(cid) => setConvs((cs) => cs?.filter((c) => c._id !== cid))} /> : (
            <div className="flex h-full items-center justify-center"><Empty icon={MessageCircle} title="Select a chat" text="Choose a conversation to start messaging" /></div>
          )}
        </div>
      </div>
    </div>
  );
}
