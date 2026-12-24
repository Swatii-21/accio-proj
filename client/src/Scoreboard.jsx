import { Link } from 'react-router-dom';
import { useLiveFeed } from './useLiveFeed.js';

const extra = { wide: 'wd', noball: 'nb', legbye: 'lb' };
const label = (b) => b.wicket ? 'W' : b.extraType ? `${b.runs + b.extras}${extra[b.extraType]}` : String(b.runs);
const tone = (b) => b.wicket ? 'bg-red-600' : b.runs >= 4 ? 'bg-green-600' : 'bg-[#26365f]';
const describe = (b) => b.wicket ? 'Wicket' : b.runs === 6 ? 'Six' : b.runs === 4 ? 'Four'
  : b.extraType ? { wide: 'Wide', noball: 'No ball', legbye: 'Leg bye' }[b.extraType]
  : b.runs === 0 ? 'No run' : `${b.runs} run${b.runs > 1 ? 's' : ''}`;

const Chip = ({ ball }) => <span className={`grid size-11 shrink-0 place-items-center rounded-full text-lg font-bold ${tone(ball)}`}>{label(ball)}</span>;

const Team = ({ name, batting }) => (
  <div className="flex flex-col items-center gap-2 text-center">
    <span aria-hidden="true" className={`grid size-16 place-items-center rounded-full border-4 text-xl font-bold ${batting ? 'border-yellow-400' : 'border-blue-500'}`}>{name.split(' ').map((w) => w[0]).join('')}</span>
    <span className="text-lg leading-tight font-bold">{name}</span>
  </div>
);

const Soon = ({ id, title, action, children }) => (
  <section id={id} className="panel">
    <h2 className="text-lg font-bold">{title}</h2>
    <p className="mb-3 text-sm text-yellow-300">Not connected yet</p>
    {action && !sessionStorage.getItem('token')
      ? <Link to="/login" className="btn block text-center">Log in to {action}</Link>
      : children}
  </section>
);

export default function Scoreboard() {
  const { score, balls, connected } = useLiveFeed();
  if (!score) return <p role="status" className="py-20 text-center">Loading the live match…</p>;
  const latest = balls[0];
  const recent = balls.slice(0, 6).reverse();
  const overs = score.overs;

  return (
    <div className="grid gap-3 xl:h-[calc(100vh-1.5rem)] xl:grid-cols-[minmax(0,1fr)_24rem]">
      <div className="flex min-w-0 flex-col gap-3 xl:overflow-y-auto">
        <section className="panel hero shrink-0">
          <p role="status" className="flex justify-between text-sm">
            <span className="rounded-full bg-red-600 px-3 py-1 font-bold">{connected ? '● LIVE' : 'Reconnecting…'}</span>
            <span>T20, match ID demo</span>
          </p>
          <div className="mt-4 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
            <Team name={score.battingTeam} batting />
            <div className="text-center" aria-live="polite">
              <p className="text-6xl font-bold text-yellow-300 drop-shadow-[0_0_24px_rgba(250,204,21,.45)] sm:text-7xl">{score.runs}/{score.wickets}</p>
              <p>({overs} overs)</p>
            </div>
            <Team name={score.bowlingTeam} />
          </div>
          <p className="mt-3 text-center">Run rate {score.runRate.toFixed(2)} | Target {score.target ?? '—'}</p>
          {score.target && <p className="text-center font-bold text-yellow-300">Need {Math.max(0, score.target - score.runs)} runs from {120 - score.legalBalls} balls</p>}
        </section>

        <section className="panel flex min-h-64 flex-1 flex-col">
          <h2 className="mb-2 text-lg font-bold">📣 Ball-by-ball commentary</h2>
          <ol className="max-h-72 min-h-0 flex-1 space-y-2 overflow-y-auto [overflow-anchor:none] xl:max-h-none xl:basis-0" tabIndex={0}>
            {balls.map((b) => (
              <li key={b.seq} className="flex items-center gap-3 rounded-lg bg-[#132146] p-2">
                <Chip ball={b} />
                <p>{b.commentary?.text || `${describe(b)}: ${b.bowler} to ${b.batter}`}</p>
                <span className="ml-auto text-sm text-slate-400">{b.over - 1}.{b.ballNumber}</span>
              </li>
            ))}
          </ol>
        </section>

        <div className="grid shrink-0 gap-3 md:grid-cols-2">
          <section className="panel">
            <h2 className="mb-3 text-lg font-bold">📊 Recent deliveries</h2>
            <ul className="flex flex-wrap gap-2">{recent.map((b) => <li key={b.seq}><Chip ball={b} /></li>)}</ul>
          </section>
          <dl className="panel grid grid-cols-3 items-center text-center">
            {[['Overs', overs], ['Runs', `${score.runs}/${score.wickets}`], ['Run rate', score.runRate.toFixed(2)]].map(([k, v]) => (
              <div key={k}><dt className="text-slate-400">{k}</dt><dd className="text-2xl font-bold">{v}</dd></div>
            ))}
          </dl>
          <Soon title="🎯 Predict the next over" action="predict">
            <div className="grid grid-cols-3 gap-2">{['0–5', '6–10', '11+'].map((x) => <button key={x} disabled className="field">{x}</button>)}</div>
            <button disabled className="btn mt-3 w-full">Submit prediction</button>
          </Soon>
          <Soon id="ask" title="✨ Ask the Match" action="ask">
            <input disabled aria-label="Question" placeholder="Who is the top scorer?" className="field" />
            <button disabled className="btn mt-3 w-full">Ask</button>
          </Soon>
        </div>
      </div>

      <div className="flex flex-col gap-3 *:last:flex-1">
        <Soon id="leaderboard" title="🏆 Leaderboard">
          <table className="w-full text-left text-sm"><thead><tr><th>Rank</th><th>Fan</th><th>Points</th><th>Correct</th></tr></thead></table>
        </Soon>
        <Soon title="💬 Fan chat" action="chat">
          <input disabled aria-label="Message" placeholder="Type your message" className="field" />
          <button disabled className="btn mt-3 w-full">Send</button>
        </Soon>
      </div>
    </div>
  );
}
