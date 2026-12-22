import test from 'node:test';
import assert from 'node:assert/strict';
import { applyBall, newInnings } from '../src/services/scoring.js';
import { randomOutcome } from '../src/simulator/outcomes.js';
const o = (x) => ({ bat: 0, extras: 0, extraType: null, wicket: false, ran: 0, ...x });

test('wide and no-ball add runs but not legal balls', () => {
  let s = applyBall(newInnings(), o({ extras: 1, extraType: 'wide' })).state;
  s = applyBall(s, o({ bat: 4, extras: 1, extraType: 'noball', ran: 4 })).state;
  assert.deepEqual([s.runs, s.legalBalls], [6, 0]);
});
test('totals stay consistent across many innings', () => {
  let s = newInnings(), total = 0, key = '';
  for (let i = 0; i < 5000; i++) {
    const r = applyBall(s, randomOutcome()); s = r.state;
    const k = `${s.cycle}-${s.innings}`;
    if (k !== key) { key = k; total = 0; }
    total += r.ball.runs + r.ball.extras;
    assert.equal(s.runs, total);
    assert.ok(s.wickets <= 10 && s.legalBalls <= 120);
  }
  assert.ok(s.cycle > 1);
});
