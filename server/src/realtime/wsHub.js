import { WebSocketServer, WebSocket } from 'ws';
import Ball from '../models/ball.js';
import { events } from '../simulator/engine.js';

const toEvent = ({ _id, stateAfter: s, ...ball }) => ({
  type: 'ball', seq: ball.seq, matchId: ball.matchId, ball,
  score: {
    cycle: s.cycle, innings: s.innings, battingTeam: ball.battingTeam, bowlingTeam: ball.bowlingTeam,
    runs: s.runs, wickets: s.wickets, legalBalls: s.legalBalls,
    overs: `${Math.floor(s.legalBalls / 6)}.${s.legalBalls % 6}`, runRate: s.runRate, target: s.target,
  },
});

export function attachWsHub(server) {
  const wss = new WebSocketServer({ noServer: true, maxPayload: 1024 });
  server.on('upgrade', (req, socket, head) => {
    if (new URL(req.url, 'http://x').pathname === '/ws')
      wss.handleUpgrade(req, socket, head, (ws) => wss.emit('connection', ws, req));
  });
  const rooms = new Map(); // matchId -> Set of clients

  const send = (c, event, data = JSON.stringify(event)) => {
    if (event.seq <= c.last || c.ws.readyState !== WebSocket.OPEN) return;
    if (c.ws.bufferedAmount > 5e6) return c.ws.terminate(); // too slow: it reconnects with since
    c.ws.send(data);
    c.last = event.seq;
  };
  const onBall = (doc) => {
    const event = toEvent(doc), data = JSON.stringify(event); // serialise once for everyone
    for (const c of rooms.get(doc.matchId) ?? []) c.buffer ? c.buffer.push(event) : send(c, event, data);
  };
  events.on('ball', onBall);
  wss.on('close', () => events.off('ball', onBall));

  wss.on('connection', async (ws, req) => {
    const query = new URL(req.url, 'http://x').searchParams;
    const matchId = query.get('matchId');
    const raw = query.get('since');
    const since = Number(raw ?? 0);
    if (matchId !== 'demo' || !Number.isInteger(since) || since < 0) return ws.close(1008, 'Bad matchId or since');

    const c = { ws, last: since, buffer: [] };
    if (!rooms.has(matchId)) rooms.set(matchId, new Set());
    rooms.get(matchId).add(c); // join first, so nothing is lost while replaying
    ws.alive = true;
    ws.on('pong', () => { ws.alive = true; });
    ws.on('error', () => ws.terminate());
    ws.on('close', () => rooms.get(matchId).delete(c));

    try {
      if (raw !== null) {
        const cursor = Ball.find({ matchId, seq: { $gt: since } }).sort({ seq: 1 }).lean().cursor();
        for await (const doc of cursor) {
          if (ws.readyState !== WebSocket.OPEN) return;
          const event = toEvent(doc), data = JSON.stringify(event);
          await new Promise((done) => ws.send(data, done)); // wait, so a long replay cannot flood memory
          c.last = event.seq;
        }
      }
      // No await below: flush and switch to live happen in one step
      for (const event of c.buffer) send(c, event);
      c.buffer = null;
    } catch (e) {
      console.error('Replay failed:', e.message);
      ws.close(1011, 'Replay failed');
    }
  });

  const heartbeat = setInterval(() => {
    for (const ws of wss.clients) {
      if (!ws.alive) ws.terminate();
      else { ws.alive = false; ws.ping(); }
    }
  }, 30000);
  wss.on('close', () => clearInterval(heartbeat));
  return wss;
}
