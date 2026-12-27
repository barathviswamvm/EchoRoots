import { z } from "zod";
import { weekDate } from "./family-week.mjs";

const id = z.string().regex(/^[a-f0-9]{48}$/);
// The built-in prompts travel as compact IDs. Each person sees the same
// question in their own edition. Typed questions remain in the sender's words.
export const tomorrowPrompt = z.union([
  z.strictObject({ topic: z.enum(["dream", "street", "joy"]) }),
  z.strictObject({ text: z.string().trim().min(2).max(96) }),
]);

export const tomorrowQuestion = z.strictObject({
  id,
  asked: z.iso.date(),
  prompt: tomorrowPrompt,
});

export function questionOpen(question, today) {
  if (!question || !today) return false;
  // A partner a calendar day ahead can answer before the walker's midnight.
  return (
    today >= weekDate(question.asked, -1) &&
    today <= weekDate(question.asked, 1)
  );
}

export function tomorrowPoint(question) {
  // The first eligible day is determined by the original question.
  // A reply recorded the next morning should still play that morning.
  const { asked, id } = tomorrowQuestion.parse(question);
  return { from: weekDate(asked, 1), count: 1, goal: 2, reply: id };
}

export function questionText(question, labels) {
  const { prompt } = tomorrowQuestion.parse(question);
  return "topic" in prompt ? labels[prompt.topic] : prompt.text;
}
