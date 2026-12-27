// Wall clock only. Never merge these minutes into motion, goals or shared records.
export const clockKey = "amma:solo-clock:v1";
export function readClock(raw) {
  try {
    const value = JSON.parse(raw);
    if (!Number.isSafeInteger(value.start) || value.start <= 0) return null;
    if (
      value.end !== null &&
      (!Number.isSafeInteger(value.end) || value.end < value.start)
    )
      return null;
    return { start: value.start, end: value.end };
  } catch {
    return null;
  }
}
export function elapsed(clock, now) {
  const t = Math.max(0, Math.floor(((clock.end ?? now) - clock.start) / 1000));
  return [Math.floor(t / 3600), Math.floor(t / 60) % 60, t % 60]
    .map((v) => String(v).padStart(2, "0"))
    .join(":");
}
