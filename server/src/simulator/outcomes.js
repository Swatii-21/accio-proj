const make = (bat = 0, extras = 0, extraType = null, wicket = false, ran = bat) =>
  ({ bat, extras, extraType, wicket, ran });
export function randomOutcome(r = Math.random()) {
  if (r < 0.04) return make(0, 1, 'wide');
  if (r < 0.06) return make([0, 1, 4][Math.floor(Math.random() * 3)], 1, 'noball');
  if (r < 0.08) return make(0, 1, 'legbye', false, 1);
  if (r < 0.13) return make(0, 0, null, true);
  if (r < 0.43) return make(0);
  if (r < 0.73) return make(1);
  if (r < 0.82) return make(2);
  if (r < 0.83) return make(3);
  if (r < 0.94) return make(4);
  return make(6);
}
