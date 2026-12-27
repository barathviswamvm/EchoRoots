import { measure } from "../../../lib/measurement.mjs";
import { bulbul, guard, failure, Problem } from "../../../lib/sarvam.mjs";
import { recapText } from "../../../lib/pace-recap.mjs";
export const maxDuration = 20;
async function handle(req: Request) {
  try {
    guard(req, 512, "pace-guide");
    const raw = await req.text();
    if (raw.length > 512) throw new Problem("Summary too long.", 413);
    const body = JSON.parse(raw);
    const text = body?.consent === true && recapText(body.stats);
    if (!text) throw new Problem("Review this summary before playing it.");
    return new Response(
      new Uint8Array(await bulbul(body.stats.language, text)),
      {
        headers: {
          "Content-Type": "audio/wav",
          "Cache-Control": "private, no-store",
        },
      },
    );
  } catch (err) {
    return failure(
      err instanceof SyntaxError ? new Problem("Invalid summary.") : err,
    );
  }
}
export function POST(req: Request): Promise<Response> {
  return measure(() => handle(req), "");
}
