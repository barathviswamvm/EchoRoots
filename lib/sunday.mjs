import { z } from "zod";
import { languages } from "./locales.mjs";
export const options = languages
  .filter(([id]) => id !== "mixed")
  .map(([id, name]) => [id.slice(0, 2), name]);
const plain = (max) =>
  z
    .string()
    .trim()
    .min(1)
    .max(max)
    .refine(
      (v) =>
        !/[<>\u0000-\u0008\u000b-\u001f\u202a-\u202e]|https?:|www\.|javascript:/i.test(
          v,
        ),
    );
const totals = {
  week: z.iso.date(),
  language: z.string().refine((v) => options.some(([, n]) => n === v)),
  steps: z.number().int().nonnegative(),
  flowers: z.number().int().min(0).max(7),
};
const weekSchema = z.object({
  ...totals,
  excerpts: z.array(z.string().trim().min(1).max(240)).max(2),
});
export function packet(input) {
  return { format: "amma-week-1", ...weekSchema.parse(input) };
}
export const brief = (week) =>
  "Use the amma-sunday-letter skill with this week packet. Return just the JSON object. Do not use connected apps or external data. " +
  JSON.stringify(packet(week));
const answer = z.strictObject({
  format: z.literal("amma-letter-1"),
  week: totals.week,
  letter: plain(700),
  question: plain(150),
  notice: plain(140),
});
export const keepsake = z.strictObject({ ...totals, ...answer.shape });
export function readLetter(text, week) {
  if (typeof text !== "string" || text.length > 8192)
    throw Error("Choose a short JSON reply from Cowork.");
  let result;
  try {
    result = answer.parse(
      JSON.parse(
        text.trim().replace(/^```(?:json)?\s*([\s\S]*?)\s*```$/i, "$1"),
      ),
    );
  } catch {
    throw Error(
      "Copy the complete JSON reply from the Sunday Letter skill, without commentary or links.",
    );
  }
  if (result.week !== week.week)
    throw Error("Choose the letter for the week ending " + week.week + ".");
  return keepsake.parse({
    ...weekSchema.omit({ excerpts: true }).parse(week),
    ...result,
  });
}
