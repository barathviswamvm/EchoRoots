import { z } from "zod";
import { minimum, maximum, targetDays } from "./fitness.mjs";
import { recentWeek, dayKey } from "./walk.mjs";

// Keep the original marathon profile readable by older clients. This separate
// encrypted envelope only exists for walkers who choose the weekly challenge.
export const journey = z.strictObject({
  monday: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  entries: z
    .array(
      z
        .strictObject({
          goal: z.number().int().min(minimum).max(maximum),
          steps: z.number().int().nonnegative().max(maximum),
          rest: z.boolean(),
          heart: z.boolean(),
        })
        .nullable(),
    )
    .length(7),
});

export function weekOf(day) {
  const date = new Date(day + "T12:00:00");
  date.setDate(date.getDate() + ((7 - date.getDay()) % 7));
  const dates = recentWeek(dayKey(date));
  return { dates, monday: dates[0], index: dates.indexOf(day) };
}

export function recordDay(previous, day, plan, days, cheer = false) {
  const { dates, monday, index } = weekOf(day);
  const current = previous?.monday === monday ? previous.entries : [];
  const joined = current.findIndex(Boolean);
  const first =
    previous && previous.monday < monday ? 0 : joined < 0 ? index : joined;
  // Preserve completed days' goals and rests. A late join never imports
  // pre-enrolment history. Only a capped count leaves the device.
  return journey.parse({
    monday,
    entries: dates.map((date, i) => {
      if (i < first || i > index) return null;
      // Walks recorded outside Together catch up at the next sync. Use a
      // previously saved target for that day, or the current plan if absent.
      if (i < index && current[i]) {
        const old = current[i];
        return {
          ...old,
          steps: Math.min(
            old.goal,
            Math.max(old.steps, days[date]?.steps || 0),
          ),
        };
      }
      if (i < index && !days[date] && plan.rest !== date) return null;
      return {
        goal: plan.goal,
        steps: Math.min(plan.goal, days[date]?.steps || 0),
        rest: plan.rest === date,
        heart: !!(cheer || current[i]?.heart),
      };
    }),
  });
}

export function fraction(entry) {
  return !entry || entry.rest ? 0 : Math.min(1, entry.steps / entry.goal);
}

export function coast(trails, day) {
  const { monday, index, dates } = weekOf(day);
  const weekly = trails.filter((t) => t?.monday === monday);
  const averages = dates.map((_, i) => {
    const active = weekly.map((t) => t.entries[i]).filter((e) => e && !e.rest);
    if (i > index || !active.length) return 0;
    return (
      active.reduce((sum, entry) => sum + fraction(entry), 0) / active.length
    );
  });
  const total = averages.reduce((a, b) => a + b, 0);
  return {
    averages,
    total,
    percent: Math.min(100, Math.floor((total * 100) / targetDays + 1e-8)),
  };
}

// Isolated example, never serialized into a real session.
export function sampleDay(day, finish, rest, heart) {
  const date = new Date(day + "T12:00:00");
  date.setDate(date.getDate() + 4 - weekOf(day).index);
  const friday = dayKey(date);
  const { monday } = weekOf(day);
  const trails = [350, 700, 1500].map((goal, i) => ({
    monday,
    entries: Array.from({ length: 7 }, (_, j) =>
      j > 4
        ? null
        : {
            goal,
            steps: j !== 4 || finish || i !== 2 ? goal : goal / 2,
            rest: j === 4 && i === 2 && rest,
            heart: j === 4 && (i === 0 || (i === 2 && heart)),
          },
    ),
  }));
  return { trails, friday };
}
