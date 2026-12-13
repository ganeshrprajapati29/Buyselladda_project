const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const { CLIENT_URLS, NODE_ENV } = require('./config/env');
const { UPLOAD_DIR } = require('./middleware/upload');
const { notFound, errorHandler } = require('./middleware/error');

const app = express();
app.set('trust proxy', 1);
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: CLIENT_URLS, credentials: true }));
app.use(compression());
app.use(express.json({ limit: '1mb', verify: (req, _res, buf) => { if (req.originalUrl.startsWith('/api/payments/webhook')) req.rawBody = buf; } }));
if (NODE_ENV !== 'test') app.use(morgan(NODE_ENV === 'production' ? 'combined' : 'dev'));
app.use('/api', rateLimit({ windowMs: 60 * 1000, limit: 300, standardHeaders: true, legacyHeaders: false }));

app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '30d', immutable: true }));

app.get('/api/health', (_req, res) => res.json({ ok: true, time: new Date() }));

// Maintenance mode (Admin > Settings): public API returns 503, admin & auth keep working
let maint = { on: false, at: 0 };
app.use('/api', async (req, res, next) => {
  if (Date.now() - maint.at > 15000) {
    try { maint = { on: (await require('./models').Setting.get()).maintenanceMode, at: Date.now() }; } catch { /* ignore */ }
  }
  if (maint.on && !/^\/(admin|auth|settings\/public|uploads|payments\/webhook)/.test(req.path)) {
    return res.status(503).json({ message: 'We are doing some maintenance. Please check back shortly.', code: 'MAINTENANCE' });
  }
  next();
});
app.use('/api/auth', require('./routes/auth'));
app.use('/api/uploads', require('./routes/uploads'));
app.use('/api/categories', require('./routes/categories'));
app.use('/api/ads', require('./routes/ads'));
app.use('/api/users', require('./routes/users'));
app.use('/api/chats', require('./routes/chats'));
app.use('/api/admin', require('./routes/adminIntegrations'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api', require('./routes/payments'));
app.use('/api', require('./routes/misc'));

app.use(notFound);
app.use(errorHandler);

module.exports = app;
