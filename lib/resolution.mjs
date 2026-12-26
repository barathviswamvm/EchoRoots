import { dayKey, recentWeek } from "./walk.mjs";
import { movement, stepLength } from "./fitness.mjs";

export const resolutionKey = "amma:resolution:v1";
export const bases = [250, 500, 1000];
const dateOK = (key) =>
  typeof key === "string" &&
  /^\d{4}-\d\d-\d\d$/.test(key) &&
  dayKey(new Date(key + "T12:00:00")) === key;
const validPair = (code) =>
  typeof code === "string" && /^[a-f0-9]{64}$/.test(code);
function offset(key, shift) {
  const date = new Date(key + "T12:00:00");
  date.setDate(date.getDate() + shift);
  return dayKey(date);
}
function steps(n) {
  return Number.isSafeInteger(n) && n > 0 ? n : 0;
}

export function readResolution(raw) {
  try {
    const plan = JSON.parse(raw || "null");
    if (!dateOK(plan?.start) || !bases.includes(plan.base)) return null;
    const dates = (list) =>
      Array.isArray(list) ? list.filter(dateOK).slice(0, 30) : [];
    const pair = validPair(plan.pair) ? plan.pair : "";
    return {
      start: plan.start,
      base: plan.base,
      rests: dates(plan.rests),
      pair,
      shared: pair ? dates(plan.shared) : [],
    };
  } catch {
    return null;
  }
}

export function stagesFor(base) {
  return Array.from({ length: 5 }, (_, i) =>
    Math.round((base * (10 + i)) / 10),
  );
}

// Recovery days stay visible on the calendar but never count as walks.
// Use calendar increments at local noon across DST, month and year boundaries.
export function resolution(plan, days, today, resting, pairCode, paired) {
  if (!plan || !dateOK(today)) return null;
  const levels = stagesFor(plan.base);
  const linked =
    validPair(pairCode) && Array.isArray(paired) && paired.length === 7;
  const week = recentWeek(today);
  const calendar = Array.from({ length: 30 }, (_, index) => {
    const date = offset(plan.start, index);
    const scheduled = [3, 6].includes(index % 7);
    const rest =
      scheduled || (date === today ? resting : plan.rests.includes(date));
    const target = rest ? 0 : levels[Math.floor(index / 7)];
    const own = date <= today ? steps(days[date]?.steps) : 0;
    const done = target > 0 && own >= target;
    const i = week.indexOf(date);
    const other = linked && i >= 0 ? steps(paired[i]) : null;
    const together =
      done &&
      linked &&
      ((plan.pair === pairCode && plan.shared.includes(date)) ||
        (other !== null && other >= target));
    return {
      date,
      target,
      own,
      other,
      done,
      together,
      rest,
      scheduled,
      number: index + 1,
    };
  });
  const current = calendar.find((d) => d.date === today);
  const finished = today > calendar[29].date;
  return {
    calendar,
    finished,
    day: current?.number ?? (finished ? 30 : 0),
    complete: calendar.filter((d) => d.done).length,
    shared: calendar.filter((d) => d.together).length,
    walks: calendar.filter((d) => !d.rest).length,
    target: current?.target ?? 0,
  };
}

// Preserve only shared achievement dates, never the other walker's totals.
// A new pairing cannot inherit achievements from an earlier household.
export function storeProgress(plan, view, code) {
  const nextPair = validPair(code) ? code : plan.pair;
  const previous = new Set(plan.pair === nextPair ? plan.shared : []);
  return {
    start: plan.start,
    base: plan.base,
    rests: view.calendar
      .filter((d) => d.rest && !d.scheduled)
      .map((d) => d.date),
    pair: nextPair,
    shared: view.calendar
      .filter((d) => d.done && (d.together || previous.has(d.date)))
      .map((d) => d.date),
  };
}

function period(days, end, cm) {
  const dates = recentWeek(end);
  const entries = dates.map((date) => ({ date, ...movement(days[date], cm) }));
  const total = entries.reduce((sum, d) => sum + d.steps, 0);
  const measured = entries.filter((d) => d.cadence !== null);
  const ms = measured.reduce((sum, d) => sum + days[d.date].movingMs, 0);
  const intervals = measured.reduce(
    (sum, d) => sum + days[d.date].intervals,
    0,
  );
  const active = entries.filter((d) => d.steps > 0).length;
  const best = entries.reduce((a, b) => (b.steps > a.steps ? b : a));
  return {
    entries,
    total,
    active,
    best,
    measured: measured.length,
    metres: Math.round((total * stepLength(cm)) / 100),
    seconds: ms ? Math.round(ms / 1000) : null,
    cadence: ms ? Math.round((60000 * intervals) / ms) : null,
    flowers: entries.filter((d) => d.steps >= 500).length,
  };
}

export function weeklyReport(days, today, cm) {
  if (!dateOK(today)) return null;
  const current = period(days, today, cm);
  const prior = period(days, offset(today, -7), cm);
  const change = prior.total ? current.total - prior.total : null;
  const percent =
    change === null ? null : Math.round((change * 100) / prior.total);
  return { current, prior, change, percent };
}

// Fictional fixture, passed only to the report renderer. No storage writes.
export function exampleReport(today) {
  if (!dateOK(today)) return null;
  const days = {};
  [
    820, 1160, 540, 0, 1950, 1240, 0, 1370, 1580, 1120, 0, 2100, 1750, 860,
  ].forEach((steps, i) => {
    const intervals = Math.max(0, steps - 3);
    days[offset(today, i - 13)] = {
      steps,
      intervals,
      movingMs: intervals * (700 - 9 * i),
    };
  });
  return weeklyReport(days, today, 70);
}
