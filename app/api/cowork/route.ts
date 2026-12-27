import { z } from "zod";
import { createWalk } from "../../../lib/walking-agent.mjs";
import { storyById } from "../../../lib/family-stories";
import { nameOf } from "../../../lib/locales.mjs";
import { guard, Problem, failure } from "../../../lib/sarvam.mjs";
import { measure } from "../../../lib/measurement.mjs";

export const maxDuration = 60;
const input = z
  .object({
    activeDays: z.number().int().min(0).max(7).optional(),
    stories: z.tuple([z.string().max(14), z.string().max(14)]),
  })
  .strict();
export async function POST(req: Request) {
  return measure(async () => {
    try {
      guard(req, 180, "cowork");
      const body = await req.text();
      if (body.length > 180) throw new Problem("Choose two sample stories.");
      const parsed = input.safeParse(JSON.parse(body));
      if (!parsed.success) throw new Problem("Choose two sample stories.");
      const [a, b] = parsed.data.stories.map(storyById);
      if (!a || !b || a.code !== b.code || a.id === b.id)
        throw new Problem("Choose two different stories in the same language.");
      const card = await createWalk(
        a,
        b,
        nameOf(a.code + "-IN"),
        parsed.data.activeDays,
      );
      return Response.json(
        { card, stories: [a.id, b.id], language: a.code },
        { headers: { "Cache-Control": "no-store" } },
      );
    } catch (e) {
      return failure(
        e instanceof SyntaxError ? new Problem("Invalid walk.") : e,
      );
    }
  }, "Sarvam Cowork");
}
