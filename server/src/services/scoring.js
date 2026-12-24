export const TEAMS = ['Ganga Kings', 'Coastal Chargers'];
const player = (team, i) => `${team.split(' ')[0]} Player ${i + 1}`;

export const newInnings = (cycle = 1, innings = 1, target = null) => ({
  cycle, innings, target, runs: 0, wickets: 0, legalBalls: 0,
  striker: 0, nonStriker: 1, complete: false, overStarted: false,
});

// outcome: { bat, extras, extraType, wicket, ran }
export function applyBall(prev, o) {
  const s = prev.complete
    ? prev.innings === 1 ? newInnings(prev.cycle, 2, prev.runs + 1) : newInnings(prev.cycle + 1)
    : { ...prev };
  const isLegal = !['wide', 'noball'].includes(o.extraType);
  const battingTeam = TEAMS[s.innings - 1], bowlingTeam = TEAMS[2 - s.innings];
  const overIndex = Math.floor(s.legalBalls / 6);
  const ball = {
    cycle: s.cycle, innings: s.innings, over: overIndex + 1, ballNumber: (s.legalBalls % 6) + 1,
    battingTeam, bowlingTeam, batter: player(battingTeam, s.striker),
    bowler: player(bowlingTeam, 10 - (overIndex % 5)),
    runs: o.bat, extras: o.extras, extraType: o.extraType, wicket: o.wicket, isLegal,
  };
  s.runs += o.bat + o.extras;
  if (isLegal) s.legalBalls += 1;
  if (o.wicket) {
    s.wickets += 1;
    s.striker = Math.min(s.wickets + 1, 10);
  } else if (o.ran % 2) [s.striker, s.nonStriker] = [s.nonStriker, s.striker];
  if (isLegal && s.legalBalls % 6 === 0) [s.striker, s.nonStriker] = [s.nonStriker, s.striker];
  s.overStarted = !(isLegal && s.legalBalls % 6 === 0);
  s.complete = s.wickets >= 10 || s.legalBalls >= 120 || (s.target !== null && s.runs >= s.target);
  s.runRate = s.legalBalls ? Number((s.runs * 6 / s.legalBalls).toFixed(2)) : 0;
  return { state: s, ball };
}
