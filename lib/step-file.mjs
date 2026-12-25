import { advance } from "./walk.mjs";
export function parseSteps(raw, today) {
  if (typeof raw !== "string" || raw.length > 192)
    throw Error("Choose the original step file.");
  let data;
  try {
    data = JSON.parse(raw);
  } catch {}
  if (
    !data ||
    data.format !== "amma-steps-1" ||
    Object.keys(data).length !== 3 ||
    !Number.isSafeInteger(data.steps) ||
    data.steps < 1 ||
    data.steps > 100000
  )
    throw Error("Choose a valid step file.");
  if (data.date !== today || !/^\d{4}-\d{2}-\d{2}$/.test(today))
    throw Error("Only today’s steps can be imported.");
  return data.steps;
}
export function mergeSteps(day, raw, today, ids) {
  const total = parseSteps(raw, today);
  return { ...day, ...advance(day, Math.max(0, total - day.steps), ids) };
}
