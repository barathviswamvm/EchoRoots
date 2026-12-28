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

function groupFor(day) {
  if (!observed(day) || day.steps < Math.ceil(day.walkMark.target / 2))
    return "skip";
  return day.walkMark.playedAt === null ? "quiet" : "heard";
}

export function walkImpact(days, today) {
  return summarize(days, today, 28);
}

function summarize(days, today, length) {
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
  for (let i = 1; i <= length; i++) {
    const key = dateAt(today, -i);
    const d = days[key];
    if (groupFor(d) === "skip") continue;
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

// The experiment stores only a local date. Actual incoming audio playback,
// never the suggested itinerary, decides which group each day belongs to.
export const motivationKey = "amma:motivation:v1";
export function motivationStart(days, today) {
  return days[today]?.steps > 0 ? dateAt(today, 1) : today;
}

export function motivationWeek(days, today, start) {
  if (
    typeof start !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(start) ||
    dateAt(start, 0) !== start ||
    start > dateAt(today, 1)
  )
    return null;

  const dates = Array.from({ length: 7 }, (_, i) => dateAt(start, i));
  const completed = dates.filter((date) => date < today).length;
  const pending = today < start;
  const finished = completed === 7;
  // Close each observation at local midnight. Freeze after seven dates so
  // later walks (even a day-eight return) cannot alter a completed result.
  const result = summarize(days, dateAt(start, completed), completed);
  result.enough = finished && result.enough;
  const { heard, quiet } = result;
  const day = days[today];
  // Alternate the prompts. If a suggested note never arrived, recover the
  // missing condition on subsequent days. Never change playback settings.
  const next = finished
    ? "complete"
    : pending
      ? "pending"
      : (observed(day) && day.steps >= day.walkMark.target) ||
          (!observed(day) && day?.steps > 0)
        ? "done"
        : observed(day) && day.walkMark.playedAt !== null
          ? "finish"
          : heard.count >= 3 && quiet.count >= 3
            ? "rest"
            : heard.count < quiet.count
              ? "ask"
              : "solo";
  const slots = dates.map((date) => ({
    date,
    state:
      date < today ? groupFor(days[date]) : date === today ? "today" : "later",
  }));
  return { slots, result, completed, next, finished, pending };
}

export function motivationExample(today) {
  const start = dateAt(today, -7);
  const days = {};
  [61, 100, 0, 74, 120, 100, 112].forEach((steps, i) => {
    if (steps)
      days[dateAt(start, i)] = {
        steps,
        walkMark: { target: 100, playedAt: [1, 4, 6].includes(i) ? 50 : null },
      };
  });
  return motivationWeek(days, today, start);
}

// A local day may include more than one session. Never infer playback from an unlock.
export function afterNote(day, goal, rest = false) {
  if (
    rest ||
    !observed(day) ||
    day.walkMark.target !== goal ||
    day.walkMark.playedAt === null ||
    day.steps > 100000
  )
    return null;
  return day.steps - day.walkMark.playedAt;
}
