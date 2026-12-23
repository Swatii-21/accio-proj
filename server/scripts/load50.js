import { WebSocket } from 'ws';
const base = process.env.WS_URL || 'ws://localhost:4000';
const seconds = Number(process.env.SECONDS) || 30;
const latencies = [], clients = [];
let errors = 0, finished = false;

function connect(c) {
  c.ws = new WebSocket(`${base}/ws?matchId=demo${c.last ? `&since=${c.last}` : ''}`);
  c.ws.on('message', (m) => {
    const e = JSON.parse(m);
    if (c.last && e.seq !== c.last + 1) errors++; // gap or duplicate
    c.last = e.seq;
    c.count++;
    if (!c.replaying) latencies.push(Date.now() - Date.parse(e.ball.timestamp));
    if (Date.now() - Date.parse(e.ball.timestamp) < 1000) c.replaying = false;
  });
  c.ws.on('error', (e) => { console.error(e.message); process.exit(1); });
}
for (let i = 0; i < 50; i++) { clients.push({ last: 0, count: 0 }); connect(clients[i]); }

// Drop 10 clients for 6 seconds to exercise replay
setTimeout(() => clients.slice(0, 10).forEach((c) => {
  c.ws.close();
  setTimeout(() => { if (!finished) { c.replaying = true; connect(c); } }, 6000);
}), seconds * 300);

setTimeout(() => {
  finished = true;
  latencies.sort((a, b) => a - b);
  const at = (p) => latencies[Math.floor((latencies.length - 1) * p)];
  console.log({ clients: 50, events: latencies.length, minPerClient: Math.min(...clients.map((c) => c.count)),
    gapsOrDuplicates: errors, p50ms: at(0.5), p95ms: at(0.95), maxMs: at(1) });
  clients.forEach((c) => c.ws.close());
  process.exit(!errors && latencies.length && at(1) < 1000 ? 0 : 1);
}, seconds * 1000);
