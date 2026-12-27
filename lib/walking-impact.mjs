import { validGoal } from "./fitness.mjs";
import { dateAt } from "./seven-days.mjs";

// One local calendar day is one observation, even across pause, resume and
// multiple walks. Never back-fill from historical counts or clock-only walks.
export function observeMotion(day, goal, resting) {
  if (resting) return null;
  if (day.steps > 0) return day.walkMark ?? null;
  return validGoal(goal) ? { target: goal, playedAt: null } : null;
}

// Called by the incoming player's "playing" event. A download, an unlock,
// the sender's preview and a click that failed autoplay do not count.
export function noteStarted(day) {
  const m = day?.walkMark;
  if (!m || m.playedAt !== null || day.steps < 1 || day.steps >= m.target)
    return day;
  return { ...day, walkMark: { ...m, playedAt: day.steps } };
}

function observed(d) {
  const m = d?.walkMark;
  return (
    validGoal(m?.target) &&
    Number.isSafeInteger(d.steps) &&
    d.steps > 0 &&
    (m.playedAt === null ||
      (Number.isSafeInteger(m.playedAt) &&
        m.playedAt > 0 &&
        m.playedAt < m.target &&
        m.playedAt <= d.steps))
  );
}

export function walkImpact(days, today) {
  const group = () => ({
    count: 0,
    finished: 0,
    back: 0,
    eligible: 0,
    rate: null,
  });
  const heard = group(),
    quiet = group();
  let after = 0;
  for (let i = 1; i <= 28; i++) {
    const key = dateAt(today, -i);
    const d = days[key];
    if (!observed(d) || d.steps < Math.ceil(d.walkMark.target / 2)) continue;
    const { target, playedAt } = d.walkMark;
    const bucket = playedAt === null ? quiet : heard;
    bucket.count++;
    if (d.steps >= target) bucket.finished++;
    if (playedAt !== null) after += d.steps - playedAt;
    // Do not count a partial current day as either a return or an absence.
    if (i > 1) {
      bucket.eligible++;
      if (observed(days[dateAt(today, 1 - i)])) bucket.back++;
    }
  }
  for (const row of [heard, quiet])
    if (row.count) row.rate = Math.round((100 * row.finished) / row.count);
  return {
    heard,
    quiet,
    after: heard.count ? Math.round(after / heard.count) : null,
    enough: heard.count >= 3 && quiet.count >= 3,
  };
}

// A separate, deterministic illustration. Never placed in the pedometer store.
export function impactExample(today) {
  const days = {};
  [90, 105, 65, 0, 110, 55, 0, 73, 100, 115, 0, 100, 68].forEach((steps, i) => {
    if (!steps) return;
    days[dateAt(today, i - 14)] = {
      steps,
      walkMark: {
        target: 100,
        playedAt: [1, 4, 7, 9, 11].includes(i) ? 50 : null,
      },
    };
  });
  return walkImpact(days, today);
}
