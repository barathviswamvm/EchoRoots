import { recentWeek, interval } from "./walk.mjs";
export const stages = [
  { at: 0, name: "Sunrise" },
  { at: 1, name: "Jasmine seed" },
  { at: 3, name: "First flowers" },
  { at: 7, name: "Jasmine bush" },
  { at: 14, name: "Mango tree" },
  { at: 30, name: "Family garden" },
  { at: 100, name: "Heritage tree" },
];
export const stageFor = (n) => stages.findLastIndex((s) => s.at <= n);
export const flowerKey = "amma:flowers:v1";
// Store only the dates shared milestones were met. Never retain a partner's
// nickname, room ID, exact totals or the plaintext of a family recording.
export function sharedFlowers(raw, days, today, paired) {
  const shared = new Set();
  try {
    const dates = JSON.parse(raw || "[]");
    if (Array.isArray(dates))
      for (const date of dates)
        if (typeof date === "string" && days[date]?.steps >= interval)
          shared.add(date);
  } catch {}
  if (today && Array.isArray(paired) && paired.length === 7)
    recentWeek(today).forEach((date, i) => {
      if (days[date]?.steps >= interval && paired[i] >= interval)
        shared.add(date);
    });
  return Array.from(shared).sort();
}
// A relay can cross midnight: match it to the day its 500th step was reached,
// even when the daily story queue was different. Deleted notes never return.
export function bloomDays(days, stories, today) {
  const available = new Set(
    stories.filter((m) => m.relayStart === undefined).map((m) => m.id),
  );
  const incoming = stories
    .filter((m) => Number.isSafeInteger(m.relayStart) && m.relayStart >= 0)
    .sort((a, b) => a.relayStart - b.relayStart);
  let total = 0,
    next = 0;
  const flowers = [];
  for (const key of Object.keys(days)
    .filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k) && k <= today)
    .sort()) {
    const day = days[key];
    total += day.steps;
    const received = [];
    while (
      next < incoming.length &&
      incoming[next].relayStart + interval <= total
    ) {
      received.push(incoming[next++].id);
    }
    if (day.steps < interval && !received.length) continue;
    const ids = [
      ...new Set([
        ...received,
        ...day.unlocked.filter((id) => available.has(id)),
      ]),
    ];
    flowers.push({ key, steps: day.steps, earned: day.steps >= interval, ids });
  }
  return flowers.reverse();
}
