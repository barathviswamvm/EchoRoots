export const interval = 500;
export const goal = 1500;
export function dayKey(date = new Date()) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((x) => String(x).padStart(2, "0"))
    .join("-");
}
export function recentWeek(today) {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today + "T12:00:00");
    d.setDate(d.getDate() + i - 6);
    return dayKey(d);
  });
}
export function streak(days, today) {
  const d = new Date(today + "T12:00:00");
  if (!(days[today]?.steps >= interval)) d.setDate(d.getDate() - 1);
  let n = 0;
  while (days[dayKey(d)]?.steps >= interval) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}
// Sample-rate independent gravity baseline, hysteresis and a short cadence check.
// Count the first three peaks together only after a repeatable rhythm appears.
export function pedometer() {
  let gravity,
    lastTime,
    peak,
    period,
    count = 0,
    ready = true;
  return (time, x, y, z) => {
    if (![time, x, y, z].every(Number.isFinite)) return 0;
    const g = Math.hypot(x, y, z);
    if (gravity === undefined || time - lastTime > 1400 || time <= lastTime) {
      gravity = g;
      lastTime = time;
      peak = undefined;
      period = undefined;
      count = 0;
      ready = true;
      return 0;
    }
    const force = g - gravity;
    gravity += force * (1 - Math.exp(-(time - lastTime) / 480));
    lastTime = time;
    if (force < 0.18) ready = true;
    if (!ready || force < 1.05 || force > 11) return 0;
    ready = false;
    const delay = time - peak;
    if (delay < 300) {
      peak = time;
      count = 0;
      period = undefined;
      return 0;
    }
    peak = time;
    if (
      !count ||
      delay > 1150 ||
      (period && Math.abs(delay - period) > period * 0.42)
    ) {
      count = 1;
      period = undefined;
      return 0;
    }
    period = delay;
    count++;
    return count === 3 ? 3 : count > 3 ? 1 : 0;
  };
}
export function route(ids, recorded, offset = 0) {
  const pool = ids.length ? ids : ["amma0", "amma1", "amma2"];
  const slots = [...recorded];
  while (
    slots.length <
    Math.max(3, 3 * Math.ceil(recorded.length / 3), recorded.length + 1)
  ) {
    const unseen = pool.filter((id) => !slots.includes(id));
    slots.push(unseen[0] ?? pool[(slots.length + offset) % pool.length]);
  }
  return slots;
}
export function advance(day, delta, ids) {
  let steps = day.steps + delta,
    unlocked = [...day.unlocked];
  while (unlocked.length < Math.floor(steps / interval))
    unlocked.push(route(ids, unlocked)[unlocked.length]);
  return { steps, unlocked };
}
