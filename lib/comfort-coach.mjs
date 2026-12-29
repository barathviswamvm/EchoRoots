import { dayKey, recentWeek } from "./walk.mjs";
import { movement } from "./fitness.mjs";
import { simulatedPace } from "./encourage-walk.mjs";

// Each measured day gets one vote. Exclude today and totals without actual
// cadence samples, including files imported into an otherwise empty day.
export function usualRhythm(days, today) {
  if (!today) return null;
  const yesterday = new Date(today + "T12:00:00");
  yesterday.setDate(yesterday.getDate() - 1);
  const measured = recentWeek(dayKey(yesterday))
    .flatMap((key) => {
      const day = days[key];
      const { cadence, seconds } = movement(day);
      return cadence && seconds && seconds >= 60 ? [cadence] : [];
    })
    .sort((a, b) => a - b);
  if (measured.length < 2) return null;
  const mid = Math.floor(measured.length / 2);
  return Math.round((measured[mid] + measured[measured.length - 1 - mid]) / 2);
}
export function aboveUsual(baseline, current, intervals) {
  return Boolean(
    baseline && current && intervals >= 30 && current * 100 > baseline * 115,
  );
}

// Recovery intervals sit entirely inside the brisk portion. They run on
// elapsed walking time so pausing never spends recovery time.
export function easyWindow(total, elapsed, windows) {
  const last = windows.at(-1);
  if (elapsed < total / 5 || elapsed >= total * 0.8 || last?.end > elapsed)
    return windows;
  return [
    ...windows,
    { start: elapsed, end: Math.min(total * 0.8, elapsed + 60) },
  ];
}

// Simulated steps alone use the planned rhythm. The motion track always
// comes straight from the phone. Already earned steps never change.
export function intervalPreview(total, elapsed, gentle, windows) {
  if (!windows.length) return simulatedPace(total, elapsed, gentle);
  const base = simulatedPace(total, elapsed, gentle);
  const brisk = Math.max(0, Math.min(elapsed, total * 0.8) - total / 5);
  const limit = Math.min(gentle ?? elapsed, elapsed, total * 0.8);
  const slow = windows.reduce(
    (n, x) => n + Math.max(0, Math.min(x.end, limit) - x.start),
    0,
  );
  const fast = Math.max(0, Math.min(brisk, limit - total / 5) - slow);
  const seconds =
    Math.min(total / 5, elapsed) * 80 +
    fast * 96 +
    (brisk - fast + Math.max(0, elapsed - total * 0.8)) * 72;
  const lowered = windows.some(x=>elapsed>=x.start && elapsed<x.end);
  return {
    steps: Math.floor(seconds / 60),
    cadence: lowered ? 72 : base.cadence,
  };
}
