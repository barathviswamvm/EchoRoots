import { measure } from "../../../lib/measurement.mjs";
import { guard, failure, Problem } from "../../../lib/sarvam.mjs";
import { challenge } from "../../../lib/inspiration.mjs";
export const maxDuration = 40;
async function handle(req: Request) {
  try {
    guard(req, 8000);
    const b = await req.text();
    if (b.length > 8000) throw new Problem("Choose a shorter passage.");
    return Response.json(await challenge(JSON.parse(b)), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (e) {
    return failure(
      e instanceof SyntaxError ? new Problem("Invalid story.") : e,
    );
  }
}

export function POST(req: Request): Promise<Response> {
  return measure(() => handle(req), "");
}
