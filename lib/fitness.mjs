import { interval, goal as initialGoal, recentWeek, dayKey } from "./walk.mjs";

export const minimum = 50;
export const maximum = 50000;
export const targetDays = 5;
export const planKey = "amma:pace:v1";

export function validGoal(value) {
  return Number.isSafeInteger(value) && value >= minimum && value <= maximum;
}

function offset(key, n) {
  const date = new Date(key + "T12:00:00");
  date.setDate(date.getDate() + n);
  return dayKey(date);
}

// Only the previous seven full calendar days inform the suggestion. An unfinished
// walk, a simulation, or one unusually long day should not move the goal.
export function suggestGoal(days, today) {
  const active = recentWeek(offset(today, -1))
    .map((key) => days[key]?.steps)
    .filter((value) => Number.isSafeInteger(value) && value > 0)
    .sort((a, b) => a - b);
  if (active.length < 3) return null;
  const midpoint = Math.floor(active.length / 2);
  const median =
    active.length % 2
      ? active[midpoint]
      : (active[midpoint - 1] + active[midpoint]) / 2;
  return Math.max(minimum, Math.min(maximum, Math.round(median / 50) * 50));
}

// A specific date rather than a persistent toggle ensures that tomorrow always
// starts fresh. Historic goals are never used to recalculate shared flowers.
export function readPlan(raw) {
  const fallback = { goal: initialGoal, rest: "" };
  try {
    const stored = JSON.parse(raw || "null");
    if (!validGoal(stored?.goal)) return fallback;
    return {
      goal: stored.goal,
      rest:
        typeof stored.rest === "string" &&
        /^\d{4}-\d{2}-\d{2}$/.test(stored.rest)
          ? stored.rest
          : "",
    };
  } catch {
    return fallback;
  }
}

const count = (value) => (Number.isSafeInteger(value) && value > 0 ? value : 0);

export function fitnessWeek(days, today, partnerSteps) {
  const paired = Array.isArray(partnerSteps);
  const dates = recentWeek(today);
  const walk = dates.map((key, i) => {
    const steps = count(days[key]?.steps);
    // Pair history is seven calendar slots, oldest first. A partial/malformed
    // payload must never attribute another person's steps to the wrong day.
    const other =
      paired && partnerSteps.length === dates.length
        ? count(partnerSteps[i])
        : 0;
    const earned = steps >= interval && (!paired || other >= interval);
    return { key, steps, other, earned };
  });
  const total = walk.reduce((n, d) => n + d.steps, 0);
  const previous = recentWeek(offset(today, -7)).reduce(
    (n, key) => n + count(days[key]?.steps),
    0,
  );
  const flowerCount = walk.filter((d) => d.earned).length;
  // Leave today open until midnight. Shared history is limited to this week.
  let run = 0;
  for (let i = walk[6].earned ? 6 : 5; i >= 0 && walk[i].earned; i--) run++;
  return { walk, total, previous, flowerCount, run };
}
