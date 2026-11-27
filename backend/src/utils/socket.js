const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const { JWT_SECRET, CLIENT_URLS } = require('../config/env');
const User = require('../models/User');

let io = null;
const online = new Map(); // userId -> connection count

function initSocket(server) {
  io = new Server(server, { cors: { origin: CLIENT_URLS, credentials: true } });

  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token || socket.handshake.query?.token;
      const { id } = jwt.verify(token, JWT_SECRET);
      socket.userId = id;
      next();
    } catch {
      next(new Error('unauthorized'));
    }
  });

  io.on('connection', (socket) => {
    const uid = socket.userId;
    socket.join(`user:${uid}`);
    online.set(uid, (online.get(uid) || 0) + 1);
    io.emit('presence', { userId: uid, online: true });

    socket.on('typing', ({ conversationId, to }) => {
      if (to) io.to(`user:${to}`).emit('typing', { conversationId, from: uid });
    });

    socket.on('disconnect', async () => {
      const n = (online.get(uid) || 1) - 1;
      if (n <= 0) {
        online.delete(uid);
        io.emit('presence', { userId: uid, online: false });
        await User.updateOne({ _id: uid }, { lastSeen: new Date() }).catch(() => {});
      } else online.set(uid, n);
    });
  });
  return io;
}

function emitToUser(userId, event, payload) {
  if (io) io.to(`user:${userId}`).emit(event, payload);
}

function isOnline(userId) {
  return online.has(String(userId));
}

module.exports = { initSocket, emitToUser, isOnline };
