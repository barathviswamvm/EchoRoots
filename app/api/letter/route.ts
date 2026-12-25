import { measure } from "../../../lib/measurement.mjs";
import { guard, failure } from "../../../lib/sarvam.mjs";
import { letter } from "../../../lib/inspiration.mjs";
export const maxDuration = 110;
async function handle(req: Request) {
  try {
    guard(req, 2400000);
    const q = new URL(req.url).searchParams;
    return Response.json(
      await letter(
        Buffer.from(await req.arrayBuffer()),
        q.get("language"),
        q.get("mode"),
        req.signal,
      ),
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (e) {
    return failure(e);
  }
}

export function POST(req: Request): Promise<Response> {
  return measure(() => handle(req), "Document AI");
}
