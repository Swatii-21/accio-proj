import { useLiveFeed } from './useLiveFeed.js';

const label = (b) => b.wicket ? 'W' : b.extraType ? `${b.runs + b.extras}${{ wide: 'wd', noball: 'nb', legbye: 'lb' }[b.extraType]}` : String(b.runs);

export default function Scoreboard() {
  const { score, balls, connected } = useLiveFeed();
  if (!score) return <p>Loading live match…</p>;
  const over = balls.filter((b) => b.cycle === score.cycle && b.innings === score.innings && b.over === balls[0].over).reverse();
  const chips = (list) => (
    <ul className="flex flex-wrap gap-2">{list.map((b) => <li key={b.seq} className="rounded-full bg-slate-700 px-3 py-1">{label(b)}</li>)}</ul>
  );
  return (
    <div className="space-y-4">
      <section className="rounded-lg bg-emerald-900 p-5">
        <p role="status" className="text-sm">{connected ? '● LIVE' : 'Reconnecting…'} · Innings {score.innings}</p>
        <p className="text-4xl font-bold" aria-live="polite">{score.battingTeam} {score.runs}/{score.wickets}</p>
        <p>Overs {score.overs} · Run rate {score.runRate.toFixed(2)}{score.target && ` · Target ${score.target}`}</p>
        <p>Bowling: {score.bowlingTeam}</p>
      </section>
      <section><h2 className="font-bold">Current over</h2>{chips(over)}</section>
      <section><h2 className="font-bold">Recent balls</h2>{chips(balls.slice(0, 12))}</section>
      <section><h2 className="font-bold">Ball by ball</h2>
        <ul>{balls.slice(0, 10).map((b) => <li key={b.seq}>{b.over - 1}.{b.ballNumber} {b.bowler} to {b.batter}: {label(b)}</li>)}</ul>
      </section>
    </div>
  );
}
