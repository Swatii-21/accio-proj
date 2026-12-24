import Prediction from '../models/prediction.js';
import Ball from '../models/ball.js';
import { events, exclusive } from '../simulator/engine.js';

export const BUCKETS = ['0-5', '6-10', '11+'];
export const bucketOf = (runs) => BUCKETS[runs <= 5 ? 0 : runs <= 10 ? 1 : 2];
export const pointsFor = (guess, actual) =>
  [10, 3, 0][Math.abs(BUCKETS.indexOf(guess) - BUCKETS.indexOf(actual))];
const fail = (status, message) => Object.assign(new Error(message), { status });

export const submit = (userId, matchId, { innings, over, bucket }) => exclusive(async (s) => {
  if (![1, 2].includes(innings) || !Number.isInteger(over) || over < 1 || over > 20 || !BUCKETS.includes(bucket))
    throw fail(400, 'Need innings 1-2, over 1-20 and bucket 0-5, 6-10 or 11+');
  // A finished innings means the next one has no over started yet
  const now = s.complete
    ? { cycle: s.cycle + (s.innings === 2), innings: 3 - s.innings, started: 0 }
    : { cycle: s.cycle, innings: s.innings, started: Math.floor(s.legalBalls / 6) + (s.overStarted ? 1 : 0) };
  let { cycle } = now;
  if (innings === now.innings && over <= now.started) throw fail(409, 'Predictions for this over are locked');
  if (innings < now.innings) {
    if (over !== 1) throw fail(409, 'Predictions for this over are locked');
    cycle += 1; // first over of the next match
  }
  try {
    return await Prediction.create({ userId, matchId, cycle, innings, over, bucket });
  } catch (e) {
    if (e.code === 11000) throw fail(409, 'You already predicted this over');
    throw e;
  }
});

export async function settle(key) {
  const balls = await Ball.find(key).lean();
  if (!balls.length) return;
  const actual = bucketOf(balls.reduce((n, b) => n + b.runs + b.extras, 0));
  for (const p of await Prediction.find({ ...key, scored: false }))
    // scored:false in the filter means points can only be written once
    await Prediction.updateOne({ _id: p._id, scored: false }, { scored: true, points: pointsFor(p.bucket, actual) });
  events.emit('leaderboard', key.matchId);
}
const keyOf = ({ matchId, cycle, innings, over }) => ({ matchId, cycle, innings, over });

export function startScoring() {
  events.on('ball', (b) => {
    const s = b.stateAfter;
    if (s.complete || (b.isLegal && s.legalBalls % 6 === 0))
      settle(keyOf(b)).catch((e) => console.error('Scoring failed:', e.message));
  });
}
// After a restart, score overs that finished while unscored
export async function settlePending() {
  for (const p of await Prediction.find({ scored: false }).lean()) {
    const last = await Ball.findOne(keyOf(p)).sort({ seq: -1 }).lean();
    if (last && (last.stateAfter.complete || (last.isLegal && last.stateAfter.legalBalls % 6 === 0))) await settle(keyOf(p));
  }
}
export async function leaderboard(matchId) {
  const rows = await Prediction.aggregate([
    { $match: { matchId } },
    { $group: { _id: '$userId', points: { $sum: '$points' }, predictions: { $sum: 1 },
      correct: { $sum: { $cond: [{ $eq: ['$points', 10] }, 1, 0] } } } },
    { $sort: { points: -1, correct: -1, _id: 1 } }, { $limit: 50 },
    { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user' } },
  ]);
  return rows.map(({ user, points, correct, predictions }, i) =>
    ({ rank: i + 1, name: user[0]?.name ?? 'Fan', points, correct, predictions }));
}
