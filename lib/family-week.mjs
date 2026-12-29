import { z } from "zod";
import { validGoal } from "./fitness.mjs";
import { dayKey } from "./walk.mjs";

// A date and two small sets of day slots fit the existing encrypted envelope.
// Neither last week's counts nor the user's private comparison leaves the phone.
const slots = z.number().int().min(0).max(127);
export const familyWeek = z.strictObject({
  start: z.iso.date(),
  goal: z.number().int().min(50).max(50000),
  joined: z.number().int().min(0).max(6),
  rests: slots,
});
export const sharedWeek = familyWeek.extend({ reached: slots });

export function weekDate(start, offset) {
  const d = new Date(start + "T12:00:00");
  d.setDate(d.getDate() + offset);
  return dayKey(d);
}
function activeSlot(plan, i) {
  return i >= plan.joined && i !== 2 && i !== 5 && !(plan.rests & (1 << i));
}
function count(days, date) {
  const n = days[date]?.steps;
  return Number.isSafeInteger(n) && n > 0 ? n : 0;
}

export function optionsFor(goal) {
  const cap = validGoal(goal) ? goal : 500;
  return [
    ...new Set([Math.min(cap, 500), Math.max(50, Math.floor(cap / 2)), cap]),
  ].sort((a, b) => a - b);
}

export function startWeek(start, today, goal) {
  // Joining partway through never earns credit for earlier dates. One calendar
  // day ahead is possible for two family members living in different zones.
  if (
    !z.iso.date().safeParse(start).success ||
    !z.iso.date().safeParse(today).success ||
    start > weekDate(today, 1) ||
    weekDate(start, 6) < today ||
    !validGoal(goal)
  )
    return null;
  let joined = 0;
  while (joined < 6 && weekDate(start, joined) < today) joined++;
  return familyWeek.parse({ start, goal, joined, rests: 0 });
}

export function changeRest(plan, today) {
  for (let i = plan.joined; i < 7; i++) {
    if (weekDate(plan.start, i) === today && i !== 2 && i !== 5)
      return { ...plan, rests: plan.rests ^ (1 << i) };
  }
  return plan;
}

export function weekMessage(plan, days, today) {
  if (!plan || !today) return undefined;
  let reached = 0;
  for (let i = 0; i < 7; i++) {
    const date = weekDate(plan.start, i);
    if (activeSlot(plan, i) && date <= today && count(days, date) >= plan.goal)
      reached |= 1 << i;
  }
  return { ...plan, reached };
}

// Complete calendar days only for the before/after comparison. The same
// weekday, same personal threshold and same recovery exclusions on both sides.
export function weekReport(plan, days, today, peer) {
  const partner = peer && peer.start === plan.start ? peer : null;
  const mine = weekMessage(plan, days, today);
  const rows = Array.from({ length: 7 }, (_, i) => {
    const date = weekDate(plan.start, i);
    const prior = weekDate(plan.start, i - 7);
    const joined = i >= plan.joined;
    const active = activeSlot(plan, i);
    const partnerJoined = !!partner && i >= partner.joined;
    const partnerActive = !!partner && activeSlot(partner, i);
    const both = active && partnerActive;
    const done = !!(mine.reached & (1 << i));
    const other =
      partnerActive && date <= today && !!(partner.reached & (1 << i));
    return {
      date,
      i,
      active,
      joined,
      partnerJoined,
      partnerActive,
      both,
      done,
      other,
      scheduled: i === 2 || i === 5,
      future: date > today,
      steps: joined && date <= today ? count(days, date) : 0,
      shared: done && other,
      compared: active && date < today,
      priorDone: count(days, prior) >= plan.goal,
      priorSeen: Number.isSafeInteger(days[prior]?.steps) && days[prior].steps >= 0,
    };
  });
  const compared = rows.filter((r) => r.compared);
  return {
    rows,
    shared: rows.filter((r) => r.shared).length,
    available: rows.filter((r) => r.both).length,
    mine: rows.filter((r) => r.done).length,
    planned: rows.filter((r) => r.active).length,
    // Missing history is not a missed walk. Compare the same full set of days.
    prior: compared.length > 0 && compared.every((r) => r.priorSeen)
      ? compared.filter((r) => r.priorDone).length
      : null,
    current: compared.filter((r) => r.done).length,
    compared: compared.length,
    finished: rows[6].date < today,
    partner,
  };
}

export function exampleWeek(today) {
  const start = weekDate(today, -7);
  const mine = startWeek(start, start, 1500);
  const other = startWeek(start, start, 350);
  const example = (counts) =>
    Object.fromEntries(
      counts.map((steps, i) => [
        weekDate(start, i - counts.length + 7),
        { steps },
      ]),
    );
  const days = example([
    1720, 900, 200, 1800, 860, 610, 1505, 1625, 1770, 230, 1500, 1725, 100,
    1600,
  ]);
  const peer = weekMessage(
    other,
    example([385, 283, 45, 352, 375, 80, 360]),
    today,
  );
  return { plan: mine, report: weekReport(mine, days, today, peer) };
}
