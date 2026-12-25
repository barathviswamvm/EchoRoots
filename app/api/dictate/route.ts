import { measure } from "../../../lib/measurement.mjs";
import { guard, failure, dictate } from "../../../lib/sarvam.mjs";
export const maxDuration = 35;
async function handle(req: Request) {
  try {
    guard(req, 800044);
    const data = await dictate(
      Buffer.from(await req.arrayBuffer()),
      new URL(req.url).searchParams.get("locale"),
    );
    return Response.json(data, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return failure(e);
  }
}

export function POST(req: Request): Promise<Response> {
  return measure(() => handle(req), "");
}
