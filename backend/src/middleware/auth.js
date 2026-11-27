const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../config/env');
const User = require('../models/User');
const { HttpError } = require('../utils/http');

async function resolveUser(req) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return null;
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    return await User.findById(payload.id);
  } catch {
    return null;
  }
}

// Requires a logged-in, non-banned user
async function protect(req, _res, next) {
  const user = await resolveUser(req);
  if (!user) throw new HttpError(401, 'Please login to continue');
  if (user.isBanned) throw new HttpError(403, 'Your account has been suspended');
  req.user = user;
  next();
}

// Attaches the user if a valid token is present, otherwise continues anonymously
async function optionalAuth(req, _res, next) {
  const user = await resolveUser(req);
  if (user && !user.isBanned) req.user = user;
  next();
}

function adminOnly(req, _res, next) {
  if (!req.user || req.user.role !== 'admin') throw new HttpError(403, 'Admin access only');
  next();
}

function signToken(user) {
  return jwt.sign({ id: user._id.toString() }, JWT_SECRET, {
    expiresIn: require('../config/env').JWT_EXPIRES,
  });
}

module.exports = { protect, optionalAuth, adminOnly, signToken, resolveUser };
