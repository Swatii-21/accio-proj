import Chat from '../models/chat.js';
import { events } from '../simulator/engine.js';
import { submit, leaderboard } from '../services/predictions.js';
import { moderate } from '../services/moderation.js';

const recent = new Map(); // userId -> send times (per server instance)
const missing = (req, res) => req.params.id !== 'demo' && res.status(404).json({ error: 'Match not found' });

export async function predict(req, res) {
  if (missing(req, res)) return;
  const p = await submit(req.user._id, 'demo', req.body ?? {});
  res.status(201).json({ prediction: { innings: p.innings, over: p.over, bucket: p.bucket } });
}
export async function board(req, res) {
  if (!missing(req, res)) res.json({ leaderboard: await leaderboard('demo') });
}
export async function history(req, res) {
  if (missing(req, res)) return;
  const list = await Chat.find({ matchId: 'demo' }).sort({ timestamp: -1 }).limit(50).select('name text timestamp').lean();
  res.json({ messages: list.reverse() });
}
export async function chat(req, res) {
  if (missing(req, res)) return;
  const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
  if (!text || text.length > 200) return res.status(400).json({ error: 'Message must be 1-200 characters' });
  const id = String(req.user._id), now = Date.now();
  const times = (recent.get(id) ?? []).filter((t) => now - t < 10000);
  if (times.length >= 5) return res.status(429).json({ error: 'Slow down: 5 messages per 10 seconds' });
  recent.set(id, [...times, now]);
  const verdict = await moderate(text);
  if (!verdict.allowed) return res.status(422).json({ error: 'Message rejected by moderation' });
  const m = await Chat.create({ userId: req.user._id, name: req.user.name, matchId: 'demo', text, moderationStatus: verdict.status });
  const message = { _id: m.id, name: m.name, text, timestamp: m.timestamp };
  events.emit('chat', message);
  res.status(201).json({ message });
}
