import { measure } from "../../../lib/measurement.mjs";
import { guard, failure, bulbul, Problem } from "../../../lib/sarvam.mjs";
import { workoutCue } from "../../../lib/workout.mjs";

import { replyText } from "../../../lib/walk-talk.mjs";

export const maxDuration = 20;
// Bounded by the finite list of server-authored phrases and languages.
const cache = new Map<string, Promise<Uint8Array>>();

async function handle(req: Request) {
  try {
    guard(req, 128, "workout");
    const body = await req.json().catch(() => null);
    const text =
      workoutCue(body?.language, body?.cue) ||
      replyText(body?.language, body?.cue);
    if (!text) throw new Problem("Unknown workout prompt.");
    const key = body.language + ":" + body.cue;
    let task = cache.get(key);
    const cached = !!task;
    if (!task) {
      task = bulbul(body.language, text).catch((e) => {
        cache.delete(key);
        throw e;
      });
      cache.set(key, task);
    }
    return new Response(new Uint8Array(await task), {
      headers: {
        "Content-Type": "audio/wav",
        ...(cached
          ? {
              "X-Walk-Operations": JSON.stringify([
                { service: "Bulbul", ms: 0, cached: true },
              ]),
            }
          : {}),
        "Cache-Control": "private, max-age=86400",
      },
    });
  } catch (e) {
    return failure(e);
  }
}

export function POST(req: Request): Promise<Response> {
  return measure(() => handle(req), "");
}
