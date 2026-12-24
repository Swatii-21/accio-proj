import { EventEmitter } from 'node:events';
import Ball from '../models/ball.js';
import Match from '../models/match.js';
import { applyBall, newInnings, TEAMS } from '../services/scoring.js';
import { randomOutcome } from './outcomes.js';

export const events = new EventEmitter(); // Day 2's WebSocket hub listens here
let state, seq, queue = Promise.resolve();

export async function loadEngine() {
  const last = await Ball.findOne({ matchId: 'demo' }).sort({ seq: -1 }).lean();
  state = last?.stateAfter ?? newInnings();
  seq = last?.seq ?? 0;
  await Match.updateOne({ matchId: 'demo' }, { $setOnInsert: { teams: TEAMS, status: 'live' } }, { upsert: true });
}

async function bowl() {
  const next = applyBall(state, randomOutcome());
  const doc = await Ball.create({ ...next.ball, matchId: 'demo', seq: seq + 1, stateAfter: next.state });
  state = next.state; // advance only after the save succeeds
  seq += 1;
  const s = state;
  events.emit('ball', doc.toObject());
  await Match.updateOne({ matchId: 'demo' }, {
    cycle: s.cycle, innings: s.innings, lastSeq: seq, currentScore: s.runs,
    totalWickets: s.wickets, legalBalls: s.legalBalls, currentOver: Math.floor(s.legalBalls / 6) + 1,
  }).catch((e) => console.error('Match summary update failed:', e.message));
  return doc;
}

// The timer and /simulate share this queue, so two balls never get the same seq
// Runs a task between two balls, so a lock check cannot race a delivery
export const exclusive = (task) => {
  const result = queue.then(() => task(state));
  queue = result.catch(() => {});
  return result;
};
export const nextBall = () => exclusive(bowl);

export function startEngine(ms) {
  const tick = async () => {
    const started = Date.now();
    await nextBall().catch((e) => console.error('Ball failed:', e.message));
    setTimeout(tick, Math.max(0, ms - (Date.now() - started)));
  };
  tick();
}
