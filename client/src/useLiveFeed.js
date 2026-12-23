import { useEffect, useState } from 'react';
import { api } from './api.js';

const wsBase = (import.meta.env.VITE_API_URL || 'http://localhost:4000/api').replace(/^http/, 'ws').replace(/\/api\/?$/, '');

export function useLiveFeed(matchId = 'demo') {
  const [feed, setFeed] = useState({ score: null, balls: [], connected: false });
  useEffect(() => {
    let ws, timer, stopped = false, last = null;
    const open = () => {
      ws = new WebSocket(`${wsBase}/ws?matchId=${matchId}&since=${last}`);
      ws.onopen = () => setFeed((f) => ({ ...f, connected: true }));
      ws.onmessage = ({ data }) => {
        const e = JSON.parse(data);
        if (e.type !== 'ball' || e.seq <= last) return;
        if (last && e.seq > last + 1) return ws.close(); // gap: reconnect and replay
        last = e.seq;
        setFeed((f) => ({ connected: true, score: e.score, balls: [e.ball, ...f.balls].slice(0, 30) }));
      };
      ws.onclose = () => {
        if (stopped) return;
        setFeed((f) => ({ ...f, connected: false }));
        timer = setTimeout(open, 1000 + Math.random() * 1000);
      };
    };
    const start = async () => {
      try {
        const { data } = await api.get('/matches');
        if (stopped) return;
        const match = data.matches.find((m) => m.matchId === matchId);
        last = Math.max(0, (match?.lastSeq || 0) - 30); // recent history first
        open();
      } catch {
        if (!stopped) timer = setTimeout(start, 3000);
      }
    };
    start();
    return () => { stopped = true; clearTimeout(timer); ws?.close(); };
  }, [matchId]);
  return feed;
}
