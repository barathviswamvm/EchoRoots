import { coachOptions, coachWeek, paceNames } from "./coach.mjs";
import { validGoal, maximum, minimum } from "./fitness.mjs";
import { dayKey, recentWeek } from "./walk.mjs";
import { resolution, readResolution } from "./resolution.mjs";

// Observe complete local days only. An empty day means no recorded walk, not
// that someone failed to exercise. The calendar's known rest days don't count.
/** @param {string|null} [calendar] */
export function pacePlan(days, today, plan, pace, calendar) {
  if (
    !validGoal(plan?.goal) ||
    !Object.hasOwn(paceNames, pace) ||
    !/^\d{4}-\d\d-\d\d$/.test(today)
  )
    return null;
  const month = resolution(
    readResolution(calendar),
    days,
    today,
    plan.rest === today,
    "",
    null,
  );
  const rest = new Set(
    (month?.calendar ?? []).filter((d) => d.rest).map((d) => d.date),
  );
  if (plan.rest) rest.add(plan.rest);
  const last = new Date(today + "T12:00:00");
  last.setDate(last.getDate() - 1);
  const keys = recentWeek(dayKey(last));
  const past = Object.fromEntries(
    keys.filter((k) => !rest.has(k)).map((k) => [k, days[k]]),
  );
  const history = coachWeek(past, today);
  const { week, active, median } = history;
  const typical = median === null ? null : Math.min(median, maximum);
  const met = week.filter((n) => n >= plan.goal).length;
  const samples = keys.map((k, i) => ({ steps: week[i], rest: rest.has(k) }));
  // Pause a step-up after a gap or when the current target is rarely met.
  let gap = 0;
  for (const sample of [...samples].reverse()) {
    if (sample.steps) break;
    if (!sample.rest) gap++;
  }
  const easeBack =
    active > 0 && (gap >= 2 || (active >= 3 && met * 2 < active));
  const canBuild = active >= 4 && met >= 3 && !easeBack && gap === 0;
  const options = coachOptions({
    goal: plan.goal,
    active,
    median: typical,
    pace: canBuild || pace !== "build" ? pace : "steady",
    minutes: 10,
  });
  if (!options) return null;
  const base = typical ?? 500;
  const offset = pace === "easy" ? 0.7 : 0.9;
  const reduced = Math.min(
    plan.goal,
    Math.max(minimum, Math.floor((base * offset) / 10) * 10),
  );
  const target = easeBack ? reduced : options.full;
  const reason =
    active < 3
      ? "start"
      : easeBack
        ? "resume"
        : pace === "build" && canBuild && target > plan.goal
          ? "grow"
          : "usual";
  return {
    active,
    met,
    typical,
    samples,
    resting: rest.has(today),
    target,
    reason,
  };
}
