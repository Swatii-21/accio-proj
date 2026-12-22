import test from 'node:test';
import assert from 'node:assert/strict';

const uri = process.env.TEST_MONGODB_URI;
test('auth, roles, ball saving and restart', { skip: !uri && 'set TEST_MONGODB_URI' }, async (t) => {
  process.env.MONGODB_URI = uri;
  process.env.JWT_SECRET ||= 'test-secret';
  const { default: mongoose } = await import('mongoose');
  const { app } = await import('../src/app.js');
  const engine = await import('../src/simulator/engine.js');
  const { default: User } = await import('../src/models/user.js');
  await mongoose.connect(uri, { dbName: 'krikbuzz_test' }); // only this test database is dropped
  await mongoose.connection.dropDatabase();
  await mongoose.syncIndexes();
  await engine.loadEngine();
  const server = app.listen(0);
  t.after(async () => { server.close(); await mongoose.disconnect(); });
  const call = async (path, body, token) => {
    const r = await fetch(`http://localhost:${server.address().port}/api${path}`, {
      method: body ? 'POST' : 'GET',
      headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
      body: body && JSON.stringify(body),
    });
    return { status: r.status, ...await r.json() };
  };

  const fan = { email: 'fan@test.com', password: 'password123', name: 'Fan', role: 'admin' };
  const signed = await call('/auth/signup', fan);
  assert.equal(signed.user.role, 'fan');
  assert.equal((await call('/auth/signup', fan)).status, 409);
  assert.equal((await call('/auth/login', { ...fan, password: 'wrongpass1' })).status, 401);
  assert.equal((await call('/auth/login', fan)).status, 200);
  assert.equal((await call('/matches/demo/simulate', {}, signed.token)).status, 403);
  await User.updateOne({ email: fan.email }, { role: 'admin' });
  assert.equal((await call('/matches/demo/simulate', { balls: 5 }, signed.token)).balls.length, 5);

  await Promise.all(Array.from({ length: 20 }, () => engine.nextBall()));
  await engine.loadEngine(); // same as a restart
  assert.equal((await engine.nextBall()).seq, 26);
  const { balls } = await call('/matches/demo/balls?since=20');
  assert.deepEqual(balls.map((b) => b.seq), [21, 22, 23, 24, 25, 26]);
});
