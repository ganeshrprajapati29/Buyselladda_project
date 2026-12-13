const Notification = require('../models/Notification');
const { emitToUser } = require('./socket');

/*
 * In-app notification + realtime socket + push (Firebase) + optional email.
 * email: { subject, html, cta, event, purpose } sends an email to the user's address too.
 */
async function notify(userId, title, body = '', link = '', opts = {}) {
  try {
    const n = await Notification.create({ user: userId, title, body, link });
    emitToUser(userId, 'notification', n);
    if (opts.push !== false) require('./push').pushToUser(userId, { title, body, link });
    if (opts.email) {
      const u = await require('../models').User.findById(userId).select('email name');
      if (u?.email) require('./mailer').sendMail({ to: u.email, subject: opts.email.subject || title, title: opts.email.title || title, html: opts.email.html || `<p>Hi ${u.name},</p><p>${body}</p>`, cta: opts.email.cta || (link ? { href: link, label: 'Open BuySellAdda' } : null), event: opts.email.event, purpose: opts.email.purpose });
    }
    return n;
  } catch (e) {
    console.error('notify failed', e.message);
  }
}

module.exports = notify;
