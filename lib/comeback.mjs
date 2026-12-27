import { dateAt } from "./seven-days.mjs";

// A small optional milestone after at least two full local days off.
// Never mutate the daily goal, the paired threshold or any earned steps.
export function returnTarget(days, today, goal) {
  if (!today || !Number.isSafeInteger(goal) || goal < 50) return null;
  const prior = Object.keys(days)
    .filter(
      (d) =>
        /^\d{4}-\d{2}-\d{2}$/.test(d) &&
        d < today &&
        Number.isSafeInteger(days[d]?.steps) &&
        days[d].steps > 0,
    )
    .sort()
    .reverse();
  if (!prior.length || prior[0] > dateAt(today, -3)) return null;
  const recent = prior
    .slice(0, 5)
    .map((d) => days[d].steps)
    .sort((a, b) => a - b);
  const typical = recent[Math.floor((recent.length - 1) / 2)];
  return Math.min(
    250,
    Math.max(10, Math.floor(Math.min(typical, goal) / 40) * 10),
  );
}
