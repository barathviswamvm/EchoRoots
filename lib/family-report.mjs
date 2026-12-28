import { validGoal } from "./fitness.mjs";

// Only a new step count on the same date, for the same paired walker and
// target, can move the visitor or trigger a milestone. A sync is not GPS.
export function crossing(previous, current) {
  if (
    !previous ||
    previous.id !== current.id ||
    previous.date !== current.date ||
    previous.goal !== current.goal ||
    !validGoal(current.goal) ||
    ![current.steps, previous.steps].every(
      (n) => Number.isSafeInteger(n) && n >= 0,
    ) ||
    previous.steps >= current.steps
  )
    return null;
  if (previous.steps < current.goal && current.steps >= current.goal)
    return "finish";
  const half = Math.ceil(current.goal / 2);
  if (previous.steps < half && current.steps >= half) return "half";
  return "advance";
}

// Occurs only after pressing Share. A missing or previous-day permit must
// never appear as an affirmative playback status in the paired profile.
export function sharedPlayback(permit, today) {
  if (
    typeof today === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(today) &&
    permit === today
  )
    return today;
  return undefined;
}

export function reportFacts(view, days, sample = false) {
  let after = 0,
    plays = 0,
    best = null;
  const points = [];
  for (const row of view.rows) {
    if (!row.joined || row.future || !row.active) {
      points.push(null);
      continue;
    }
    points.push(row.steps);
    if (row.steps && (!best || best.steps < row.steps))
      best = { date: row.date, steps: row.steps, i: row.i };
    // Same definition as Walking Impact. Playback is observed on this
    // phone before reaching the DAILY goal. No claim of causation.
    const mark = sample
      ? [0, 3, 6].includes(row.i)
        ? { playedAt: 750, target: 1500 }
        : null
      : days[row.date]?.walkMark;
    if (
      !mark ||
      !validGoal(mark.target) ||
      !Number.isSafeInteger(mark.playedAt) ||
      mark.playedAt < 1 ||
      mark.playedAt >= mark.target ||
      mark.playedAt > row.steps
    )
      continue;
    plays++;
    after += row.steps - mark.playedAt;
  }
  return { points, best, plays, after: plays ? after : null };
}

// Keep this allow-list independent of the device, voice and partner records.
export function postcardFacts(view, sample) {
  return {
    sample: Boolean(sample),
    mine: view.mine,
    planned: view.planned,
    shared: view.partner ? view.shared : null,
    available: view.partner ? view.available : null,
  };
}
