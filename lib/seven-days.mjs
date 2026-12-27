import { dayKey } from "./walk.mjs";
import { suggestGoal, validGoal } from "./fitness.mjs";
import { coachWeek } from "./coach.mjs";
import { z } from "zod";

export const planStore = "amma:seven:v1";
export function dateAt(start, offset) {
  const d = new Date(start + "T12:00:00");
  d.setDate(d.getDate() + offset);
  return dayKey(d);
}
// Keep targets out of model output. Only full prior days inform the new week.
// Paired data has six complete slots followed by the current, partial day.
export function bases(days, start, goal, partner) {
  function base(history, limit) {
    const cap = validGoal(limit) ? limit : 500;
    const known = suggestGoal(history, start);
    return Math.min(cap, known ?? 500);
  }
  const { active } = coachWeek(days, start);
  const theirs =
    partner?.steps?.length === 7
      ? Object.fromEntries(
          partner.steps
            .slice(0, 6)
            .map((steps, i) => [dateAt(start, i - 6), { steps }]),
        )
      : null;
  return {
    mine: base(days, goal),
    active,
    other: theirs ? base(theirs, partner.goal) : null,
  };
}
const text = z.string().min(1).max(320);
const card = z.strictObject({ title: text, notice: text, question: text });
export const weekSchema = z.strictObject({
  start: z.iso.date(),
  mine: z.number().refine(validGoal),
  active: z.number().int().min(0).max(7),
  offset: z.number().int().min(0).max(2).optional(),
  restFirst: z.boolean(),
  lang: z.string().regex(/^(en|hi|ta|te|mr|kn|ml|bn|gu|pa|or)$/),
  cards: z.array(card).length(2).nullable(),
});
export function restoreWeek(raw, today, lang) {
  try {
    const p = weekSchema.parse(JSON.parse(raw));
    if (p.lang === lang && p.start <= today && dateAt(p.start, 6) >= today)
      return p;
  } catch {}
  return null;
}
export function schedule(plan, other, limit = 50000) {
  const regular = plan.active >= 4;
  const rests = plan.restFirst
    ? regular
      ? [0, 3]
      : [0, 2, 4, 6]
    : regular
      ? [2, 5]
      : [1, 3, 5, 6];
  let walk = 0;
  return Array.from({ length: 7 }, (_, i) => {
    const rest = rests.includes(i);
    const slot = rest ? null : walk++;
    const scale = slot === null ? 0 : slot % 2 === 0 ? 0.8 : 1;
    function target(value) {
      return rest
        ? 0
        : Math.min(value, Math.max(50, Math.floor((value * scale) / 10) * 10));
    }
    const mine = target(
      Math.min(plan.mine, validGoal(limit) ? limit : plan.mine),
    );
    return {
      date: dateAt(plan.start, i),
      slot,
      mine,
      other: validGoal(other) ? target(other) : null,
      minutes: rest ? 0 : mine <= 500 ? 5 : mine <= 1000 ? 10 : 15,
    };
  });
}
