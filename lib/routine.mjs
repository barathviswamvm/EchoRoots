import { dayKey } from "./walk.mjs";
import { dateAt } from "./seven-days.mjs";
import { validGoal } from "./fitness.mjs";
import { pacePlan } from "./pace-guide.mjs";
import { paceNames } from "./coach.mjs";

// An opt-in index over the existing pedometer. Never duplicate step totals,
// exact timestamps, locations, transcripts, names or microphone data here.
export const routineKey = "amma:routine:v1";
export const emptyRoutine = () => ({ v: 1, days: {} });

export function readRoutine(raw, today) {
  try {
    const value = JSON.parse(raw || "null");
    if (
      value?.v !== 1 ||
      !value.days ||
      typeof value.days !== "object" ||
      Array.isArray(value.days)
    )
      return null;
    const memory = emptyRoutine();
    for (let i = 0; i < 14; i++) {
      const date = dateAt(today, -i);
      const item = value.days[date];
      if (!item) continue;
      const time =
        Number.isInteger(item.time) && item.time >= 0 && item.time < 4
          ? item.time
          : null;
      const effort =
        typeof item.effort === "string" && Object.hasOwn(paceNames, item.effort)
          ? item.effort
          : null;
      if (time !== null || effort) memory.days[date] = { time, effort };
    }
    return memory;
  } catch {
    return null;
  }
}

export function remember(memory, date, event) {
  if (!memory) return null;
  const old = memory.days[date] ?? { time: null, effort: null };
  let next = old;
  if (
    Number.isInteger(event.hour) &&
    event.hour >= 0 &&
    event.hour < 24 &&
    old.time === null
  ) {
    const h = event.hour;
    next = {
      ...next,
      time: h < 5 || h >= 21 ? 3 : h < 12 ? 0 : h < 17 ? 1 : 2,
    };
  }
  if (
    typeof event.effort === "string" &&
    Object.hasOwn(paceNames, event.effort)
  ) {
    next = { ...next, effort: event.effort };
  }
  if (next === old) return memory;
  return { v: 1, days: { ...memory.days, [date]: next } };
}

export function saveRoutine(value) {
  if (value) localStorage.setItem(routineKey, JSON.stringify(value));
  else localStorage.removeItem(routineKey);
  window.dispatchEvent(new Event(routineKey));
}

export function logRoutine(event, today = dayKey()) {
  try {
    if (today !== dayKey()) return;
    const memory = readRoutine(localStorage.getItem(routineKey), today);
    const next = remember(memory, today, event);
    if (next && next !== memory) saveRoutine(next);
  } catch {
    // Losing this optional history cannot interrupt a walk.
  }
}

// One observation per complete motion day. Imported, simulated, clock-only
// and rest days have no motion mark. An old "build" choice never escalates a
// new goal automatically. The walker must confirm every suggested target.
export function routineStats(memory, days, today, plan) {
  const observed = {};
  let last = null;
  const slots = [0, 0, 0, 0];
  let count = 0;
  for (let index = 1; index < 14; index++) {
    const date = dateAt(today, -index);
    const row = memory?.days[date];
    const day = days[date];
    const target = day?.walkMark?.target;
    if (
      !Number.isInteger(row?.time) ||
      !validGoal(target) ||
      !Number.isSafeInteger(day?.steps) ||
      day.steps <= 0 ||
      plan.rest === date
    )
      continue;
    observed[date] = day;
    count++;
    slots[row.time]++;
    last ??= { date, steps: day.steps, goal: target, effort: row.effort };
  }
  const high = Math.max(...slots);
  const period = high >= 2 && high * 2 > count ? slots.indexOf(high) : null;
  const effort =
    memory?.days[today]?.effort ||
    (last?.effort === "easy" ? "easy" : "steady");
  const suggestion = pacePlan(observed, today, plan, effort, null);
  return {
    count,
    last,
    period,
    high,
    effort,
    target:
      suggestion?.active && !suggestion.resting ? suggestion.target : null,
  };
}

export function exampleRoutine(today) {
  const memory = emptyRoutine(),
    days = {};
  [820, 850, 900].forEach((steps, i) => {
    const date = dateAt(today, -i - 1);
    memory.days[date] = { time: i < 2 ? 2 : 0, effort: "steady" };
    days[date] = { steps, walkMark: { target: 800, playedAt: null } };
  });
  return routineStats(memory, days, today, { goal: 900, rest: "" });
}
