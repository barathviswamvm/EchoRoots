import { z } from "zod";
import { guard, failure, post, Problem } from "../../../lib/sarvam.mjs";
import { measure } from "../../../lib/measurement.mjs";
import { coachOptions, tips, validatePick } from "../../../lib/coach.mjs";

export const maxDuration = 25;
const request = z.strictObject({
  consent: z.literal(true),
  active: z.number().int(),
  goal: z.number().int(),
  median: z.number().int().nullable(),
  pace: z.enum(["easy", "steady", "build"]),
  minutes: z.number().int(),
});
const properties = {
  choice: { type: "string", enum: ["comfort", "full"] },
  tip: { type: "string", enum: Object.keys(tips) },
};
async function handle(req: Request) {
  try {
    guard(req, 1024, "coach");
    const raw = await req.text();
    if (raw.length > 1024)
      throw new Problem("Use the short walking summary.", 413);
    let input: unknown;
    try {
      input = JSON.parse(raw);
    } catch {
      throw new Problem("Choose a supported walking plan.");
    }
    const data = request.safeParse(input);
    if (!data.success)
      throw new Problem("Check your choices before requesting a plan.");
    const { consent, ...summary } = data.data;
    const options = coachOptions(summary);
    if (!consent || !options)
      throw new Problem("Choose a supported walking plan.");
    const result = await post(
      "Sarvam 105B",
      "/v2/chat/completions",
      {
        model: "sarvam-105b",
        reasoning_effort: null,
        temperature: 0.15,
        max_tokens: 200,
        response_format: {
          type: "json_schema",
          json_schema: {
            name: "walking_plan",
            strict: true,
            schema: {
              type: "object",
              properties,
              required: Object.keys(properties),
              additionalProperties: false,
            },
          },
        },
        messages: [
          {
            role: "system",
            content:
              "Select a daily walking target and one habit tip. Active is days walked in the last seven full days. Median is the rounded step count on walking days, null when history is sparse. Minutes is available time for this session, goal is the current daily target. Pick comfort or full from the two precomputed targets. Favour comfort for a short session, sparse history or easy pace. Favour full with consistent walks, enough time and a build preference. Choose one tip ID suited to the pattern. Return only the two option IDs, never generate advice.",
          },
          {
            role: "user",
            content: JSON.stringify({
              ...summary,
              targets: { comfort: options.comfort, full: options.full },
              tips,
            }),
          },
        ],
      },
      12000,
    );
    const selected = validatePick(
      JSON.parse(result.choices?.[0]?.message?.content || "null"),
    );
    if (!selected)
      throw new Problem("Keep the on-device plan for this walk.", 502);
    return Response.json(selected, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (e) {
    return failure(
      e instanceof Problem
        ? e
        : new Problem("Keep the on-device plan for this walk.", 502),
    );
  }
}
export function POST(req: Request) {
  return measure(() => handle(req));
}
