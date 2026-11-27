import { io } from 'socket.io-client';
import { API_BASE, getToken } from './api';

let socket = null;

export function connectSocket() {
  const token = getToken();
  if (!token) return null;
  if (socket?.connected || socket?.active) return socket;
  socket = io(API_BASE || undefined, { auth: { token }, transports: ['websocket', 'polling'] });
  return socket;
}

export function getSocket() {
  return socket;
}

export function disconnectSocket() {
  socket?.disconnect();
  socket = null;
}
