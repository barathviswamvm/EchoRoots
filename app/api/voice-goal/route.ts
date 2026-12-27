import { measure } from "../../../lib/measurement.mjs";
import { guard, failure, Problem, bulbul } from "../../../lib/sarvam.mjs";
import { goalSpeech } from "../../../lib/voice-goal.mjs";
import { readGoal } from "../../../lib/voice-goal-server.mjs";

export const maxDuration = 40;
export function POST(req: Request): Promise<Response> {
  return measure(async () => {
    try {
      const type = req.headers.get("content-type")?.split(";")[0].trim();
      const limit = type === "audio/wav" ? 672044 : 128;
      guard(req, limit, "voice-goal");
      const bytes = Buffer.from(await req.arrayBuffer());
      if (bytes.byteLength > limit)
        throw new Problem("Use a shorter goal.", 413);
      const headers = { "Cache-Control": "private, no-store" };
      if (type === "audio/wav") {
        return Response.json(
          await readGoal(new URL(req.url).searchParams.get("language"), bytes),
          { headers },
        );
      }
      if (type !== "application/json")
        throw new Problem("Unsupported input.", 415);
      let body;
      try {
        body = JSON.parse(bytes.toString());
      } catch {
        throw new Problem("Invalid goal.");
      }
      // Only a validated number and a fixed localized sentence can reach TTS.
      const text = goalSpeech(body?.language, body?.goal);
      if (!text || Object.keys(body).length !== 2)
        throw new Problem("Check your goal and language.");
      return new Response(new Uint8Array(await bulbul(body.language, text)), {
        headers: { ...headers, "Content-Type": "audio/wav" },
      });
    } catch (e) {
      return failure(e);
    }
  });
}
