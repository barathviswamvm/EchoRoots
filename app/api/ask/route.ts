import { measure } from "../../../lib/measurement.mjs";
import { ask, guard, failure, Problem } from "../../../lib/sarvam.mjs";
export const maxDuration = 60;

async function handle(request: Request) {
  try {
    guard(request, 140000);
    const payload = await request.json().catch(() => {
      throw new Problem("Invalid question format.");
    });
    return Response.json(await ask(payload), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (e) {
    return failure(e);
  }
}

export function POST(req: Request): Promise<Response> {
  return measure(() => handle(req), "");
}
