import { dayKey } from "./walk.mjs";
import { validGoal } from "./fitness.mjs";
import { dateAt } from "./seven-days.mjs";
function calendar(date) {
  return (
    typeof date === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(date) &&
    dayKey(new Date(date + "T12:00:00")) === date
  );
}
export function futurePlan(created, date, goal) {
  if (
    !calendar(created) ||
    !calendar(date) ||
    date <= created ||
    date > dateAt(created, 366) ||
    !validGoal(goal)
  )
    return null;
  return { created, date, goal };
}
// The threshold belongs to the note. Editing today's goal must not move it.
// A day imported from a file or marked as rest has no motion observation.
// Simulated counters live outside days, and preview never reads a real note.
export function futureStatus(note, today, days, demo = false) {
  if (
    !note ||
    demo ||
    !calendar(today) ||
    !futurePlan(note.created, note.date, note.goal)
  )
    return null;
  const half = Math.ceil(note.goal / 2);
  const observed = (d) =>
    Number.isSafeInteger(d?.steps) &&
    d.steps > 0 &&
    validGoal(d?.walkMark?.target)
      ? d.steps
      : 0;
  const earned = Object.keys(days)
    .filter(
      (day) =>
        day >= note.date &&
        day <= today &&
        calendar(day) &&
        observed(days[day]) >= half,
    )
    .sort()[0];
  return {
    half,
    earned: earned ?? null,
    steps: today >= note.date ? observed(days[today]) : 0,
    ready: today >= note.date,
  };
}
