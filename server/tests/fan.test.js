import test from 'node:test';
import assert from 'node:assert/strict';
const uri = process.env.TEST_MONGODB_URI;
test('predictions, scoring, chat limit and moderation', { skip: !uri && 'set TEST_MONGODB_URI' }, async (t) => {
  process.env.MONGODB_URI = uri; process.env.JWT_SECRET ||= 'test'; delete process.env.GROQ_API_KEY;
  const { default: mongoose } = await import('mongoose');
  const { app } = await import('../src/app.js');
  const engine = await import('../src/simulator/engine.js');
  const p = await import('../src/services/predictions.js');
  await mongoose.connect(uri, { dbName: 'krikbuzz_fan_test' });
  await mongoose.connection.dropDatabase(); await mongoose.syncIndexes(); await engine.loadEngine();
  const server = app.listen(0);
  t.after(async () => { server.close(); await mongoose.disconnect(); });
  let token;
  const call = async (path, body) => {
    const r = await fetch(`http://localhost:${server.address().port}/api${path}`, {
      method: body ? 'POST' : 'GET', body: body && JSON.stringify(body),
      headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) } });
    return { status: r.status, ...await r.json() };
  };
  const guess = { innings: 1, over: 2, bucket: '6-10' };
  assert.equal((await call('/matches/demo/predictions', guess)).status, 401);
  token = (await call('/auth/signup', { name: 'Fan', email: 'f@t.com', password: 'password123' })).token;
  await engine.nextBall();
  assert.equal((await call('/matches/demo/predictions', { ...guess, over: 1 })).status, 409); // locked
  assert.equal((await call('/matches/demo/predictions', guess)).status, 201);
  assert.equal((await call('/matches/demo/predictions', guess)).status, 409); // duplicate
  let runs = 0, ball;
  do { ball = await engine.nextBall(); if (ball.over === 2) runs += ball.runs + ball.extras; }
  while (!(ball.over === 2 && ball.isLegal && ball.stateAfter.legalBalls === 12));
  const key = { matchId: 'demo', cycle: 1, innings: 1, over: 2 };
  await p.settle(key); await p.settle(key);
  const [row] = (await call('/matches/demo/leaderboard')).leaderboard;
  assert.equal(row.points, p.pointsFor('6-10', p.bucketOf(runs)));
  assert.equal((await call('/matches/demo/chat', { text: 'you idiot' })).status, 422);
  for (let i = 0; i < 4; i++) assert.equal((await call('/matches/demo/chat', { text: 'great shot' })).status, 201);
  assert.equal((await call('/matches/demo/chat', { text: 'again' })).status, 429);
  assert.equal((await call('/matches/demo/chat')).messages.length, 4);
});
