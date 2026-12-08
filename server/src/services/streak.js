// Days in a row with learning, from "YYYY-MM-DD" keys. Today without activity yet doesn't break the streak.
export const streakOf = (days, today) => {
  const set = new Set(days);
  const shift = (day, n) => new Date(Date.parse(day) + n * 86_400_000).toISOString().slice(0, 10);
  let day = set.has(today) ? today : shift(today, -1);
  let current = 0;
  while (set.has(day)) { current++; day = shift(day, -1); }
  let longest = 0, run = 0, previous;
  for (const d of [...set].sort()) {
    run = previous && shift(previous, 1) === d ? run + 1 : 1;
    longest = Math.max(longest, run);
    previous = d;
  }
  return { current, longest };
};
