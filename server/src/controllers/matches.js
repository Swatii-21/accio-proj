import Match from '../models/match.js';
import Ball from '../models/ball.js';
import { nextBall } from '../simulator/engine.js';

export const list = async (req, res) => res.json({ matches: await Match.find().lean() });

export async function balls(req, res) {
  const since = Number(req.query.since ?? 0);
  if (!Number.isInteger(since) || since < 0) return res.status(400).json({ error: 'Invalid since' });
  if (!await Match.exists({ matchId: req.params.id })) return res.status(404).json({ error: 'Match not found' });
  // Pages of 500: ask again with the last seq received
  res.json({ balls: await Ball.find({ matchId: req.params.id, seq: { $gt: since } })
    .sort({ seq: 1 }).limit(500).select('-stateAfter -_id').lean() });
}
export async function simulate(req, res) {
  const count = req.body?.balls ?? 1;
  if (req.params.id !== 'demo') return res.status(404).json({ error: 'Match not found' });
  if (!Number.isInteger(count) || count < 1 || count > 36) return res.status(400).json({ error: 'balls must be 1-36' });
  const out = [];
  for (let i = 0; i < count; i++) {
    const { stateAfter, _id, ...ball } = (await nextBall()).toObject();
    out.push(ball);
  }
  res.json({ balls: out });
}
