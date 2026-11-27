require('dotenv').config({ quiet: true });

module.exports = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: parseInt(process.env.PORT || '5055', 10),
  MONGO_URI: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/buyselladda',
  JWT_SECRET: process.env.JWT_SECRET || 'dev_only_change_me',
  JWT_EXPIRES: process.env.JWT_EXPIRES || '30d',
  CLIENT_URLS: (process.env.CLIENT_URLS || 'http://localhost:5173,http://localhost:5174')
    .split(',').map((s) => s.trim()).filter(Boolean),
  PUBLIC_URL: process.env.PUBLIC_URL || '',
  ADMIN_EMAIL: process.env.ADMIN_EMAIL || 'admin@buyselladda.com',
  ADMIN_PASSWORD: process.env.ADMIN_PASSWORD || 'Admin@12345',
  OTP_DEV_MODE: (process.env.OTP_DEV_MODE || 'true') === 'true',
};
