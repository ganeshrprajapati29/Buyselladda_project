const Notification = require('../models/Notification');
const { emitToUser } = require('./socket');

async function notify(userId, title, body = '', link = '') {
  try {
    const n = await Notification.create({ user: userId, title, body, link });
    emitToUser(userId, 'notification', n);
    return n;
  } catch (e) {
    console.error('notify failed', e.message);
  }
}

module.exports = notify;
