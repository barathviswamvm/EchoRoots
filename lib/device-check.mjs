import { pedometer } from "./walk.mjs";

// Deliberately isolated from the daily walk, story and family stores.
// Stop by hand, never at 20 detections. Over-counts must remain visible.
export function createStepCheck(now) {
  let last = now;
  let ready = false;
  let startTime;
  let detect;
  let count = 0;
  function status(t) {
    if (t - last > 5200) return "signal";
    if (t - (startTime ?? now) >= 120000) return "timeout";
    return detect ? "walking" : ready ? "ready" : "connecting";
  }
  return {
    status,
    read(event, t) {
      const a = event.accelerationIncludingGravity;
      if (
        !a ||
        ![event.timeStamp, a.x, a.y, a.z].every(Number.isFinite) ||
        Math.hypot(a.x, a.y, a.z) < 2
      )
        return;
      last = t;
      if (detect) count += detect(event.timeStamp, a.x, a.y, a.z);
      if (!ready) {
        ready = true;
        return "ready";
      }
    },
    start(t) {
      if (status(t) !== "ready") return false;
      startTime = t;
      detect = pedometer();
      return true;
    },
    finish(t) {
      if (status(t) !== "walking") return null;
      return count;
    },
  };
}

// Accept the decimal digits on the keyboards used by the eleven locales.
export function parseManualCount(value, maxDigits = 3) {
  const digits = String(value)
    .trim()
    .replace(/[\u0966-\u0d6f]/gu, (c) => {
      const offset = (c.charCodeAt(0) - 0x966) % 0x80;
      return offset < 10 ? String(offset) : c;
    });
  return /^\d+$/.test(digits) &&
    digits.length <= maxDigits &&
    Number(digits) > 0
    ? Number(digits)
    : null;
}

export function compareCounts(sensor, manual) {
  if (
    !Number.isSafeInteger(sensor) ||
    sensor < 0 ||
    !Number.isSafeInteger(manual) ||
    manual < 1
  )
    return null;
  const delta = sensor - manual;
  return { delta, error: Math.round((1000 * Math.abs(delta)) / manual) / 10 };
}
