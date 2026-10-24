import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';

export function createNotificationServer(httpServer, { secret = process.env.JWT_ACCESS_SECRET, origin = process.env.CLIENT_ORIGIN } = {}) {
  const io = new Server(httpServer, { cors: { origin, credentials: true } });
  io.use((socket, next) => {
    try { socket.user = jwt.verify(socket.handshake.auth?.token, secret); next(); }
    catch { next(new Error('unauthorized')); }
  });
  io.on('connection', (socket) => socket.join(`user:${socket.user.sub}`));
  return { io, notifyUser: (userId, event, payload) => io.to(`user:${userId}`).emit(event, payload) };
}
