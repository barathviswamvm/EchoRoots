import { z } from "zod";
import copy from "./pace-copy.json" with { type: "json" };
import { minimum, maximum } from "./fitness.mjs";
import after from "./after-note.json" with { type: "json" };
export function afterLine(lang, n) {
  const w = after[lang];
  return n === 0
    ? w[3]
    : n === 1 && w[4]
      ? w[4]
      : w[1].replace("{n}", String(n));
}
const target = z.number().int().min(minimum).max(maximum);
export const recapSchema = z
  .strictObject({
    language: z.string().refine((code) => Object.hasOwn(copy, code)),
    steps: z.number().int().min(1).max(100000),
    goal: target,
    metres: z.number().int().min(0).max(120000),
    together: z.boolean(),
    next: target.nullable(),
    after: z.number().int().nonnegative().optional(),
  })
  .refine(
    (s) =>
      s.after === undefined ||
      (s.after < s.steps && s.steps - s.after < s.goal),
  );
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
    parsed.data.after !== undefined && afterLine(language, parsed.data.after),
    together && words.both,
    next !== null && words.next.replace("{n}", String(next)),
  ]
    .filter(Boolean)
    .join(" ");
}
