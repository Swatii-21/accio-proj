# Krikbuzz Live

Real-time cricket match centre. **Status: Day 2** (Day 1 plus live `/ws?matchId=demo&since=seq` feed, replay, live scoreboard).

## Setup
Needs Node 22 and a MongoDB Atlas cluster.

```bash
cd server
cp .env.example .env   # fill in MONGODB_URI, JWT_SECRET, admin details
npm install
npm run seed:admin
npm run dev

# second terminal
cd client
npm install
npm run dev            # http://localhost:5173
```

## API
| Method | Path | Access |
|---|---|---|
| GET | /api/health | public |
| POST | /api/auth/signup, /api/auth/login | public |
| GET | /api/matches | public |
| GET | /api/matches/:id/balls?since=seq | public, 500 per page |
| POST | /api/matches/:id/simulate `{ "balls": 1 }` | admin |

## Tests
`npm test` in `server`. Set `TEST_MONGODB_URI` to run the database test. It drops the `krikbuzz_test` database only.

## Pending
Predictions, leaderboard, chat, AI features, deployment.

## Load test
With the server running: `cd server && node scripts/load50.js` (set `WS_URL` for a deployed server).
