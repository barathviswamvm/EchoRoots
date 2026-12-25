import { linked, forward } from "../../../lib/walk-api";
import { ask, guard, failure, Problem } from "../../../lib/sarvam.mjs";
export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    if (linked) return await forward(request, "ask");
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
