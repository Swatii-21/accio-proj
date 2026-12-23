import test from 'node:test';
import assert from 'node:assert/strict';
import { WebSocket } from 'ws';

const uri = process.env.TEST_MONGODB_URI;
test('replay joins live feed with no gaps or duplicates', { skip: !uri && 'set TEST_MONGODB_URI', timeout: 30000 }, async (t) => {
  const { default: mongoose } = await import('mongoose');
  const { createServer } = await import('node:http');
  const engine = await import('../src/simulator/engine.js');
  const { attachWsHub } = await import('../src/realtime/wsHub.js');
  await mongoose.connect(uri, { dbName: 'krikbuzz_ws_test' });
  await mongoose.connection.dropDatabase();
  await mongoose.syncIndexes();
  await engine.loadEngine();
  for (let i = 0; i < 200; i++) await engine.nextBall();
  const server = createServer().listen(0);
  const wss = attachWsHub(server);
  t.after(async () => { wss.clients.forEach((c) => c.terminate()); wss.close(); server.close(); await mongoose.disconnect(); });

  const seen = [];
  const ws = new WebSocket(`ws://localhost:${server.address().port}/ws?matchId=demo&since=50`);
  const done = new Promise((resolve) => ws.on('message', (m) => {
    seen.push(JSON.parse(m).seq);
    if (seen.at(-1) >= 260) resolve();
  }));
  for (let i = 0; i < 60; i++) await engine.nextBall(); // arrives during the replay
  await done;
  assert.deepEqual(seen, Array.from({ length: 210 }, (_, i) => i + 51));
});
