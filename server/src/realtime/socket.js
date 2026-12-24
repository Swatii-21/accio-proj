import { Server } from 'socket.io';
import { events } from '../simulator/engine.js';
import { config } from '../config.js';

export function attachSocket(server) {
  const io = new Server(server, { cors: { origin: config.origin }, destroyUpgrade: false });
  io.on('connection', (socket) => socket.on('join', (id) => id === 'demo' && socket.join(id)));
  events.on('chat', (m) => io.to('demo').emit('chat', m));
  events.on('leaderboard', (id) => io.to(id).emit('leaderboard'));
  return io;
}
