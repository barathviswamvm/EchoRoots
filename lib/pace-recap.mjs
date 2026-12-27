import { z } from "zod";
import copy from "./pace-copy.json" with { type: "json" };
import { minimum, maximum } from "./fitness.mjs";
const target = z.number().int().min(minimum).max(maximum);
export const recapSchema = z.strictObject({
  language: z.string().refine((code) => Object.hasOwn(copy, code)),
  steps: z.number().int().min(1).max(100000),
  goal: target,
  metres: z.number().int().min(0).max(120000),
  together: z.boolean(),
  next: target.nullable(),
});
// Both the preview and the server use these fixed templates. The voice
// endpoint never takes arbitrary text, partner identities or date histories.
export function recapText(input) {
  const parsed = recapSchema.safeParse(input);
  if (!parsed.success) return null;
  const { steps, goal, metres, language, together, next } = parsed.data;
  const words = copy[language];
  return [
    words.today
      .replace("{s}", String(steps))
      .replace("{g}", String(goal))
      .replace("{m}", String(metres)),
    together && words.both,
    next !== null && words.next.replace("{n}", String(next)),
  ]
    .filter(Boolean)
    .join(" ");
}
