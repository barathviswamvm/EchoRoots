import { measure } from "../../../lib/measurement.mjs";
import { guard, transcribe, failure } from "../../../lib/sarvam.mjs";
export const maxDuration = 35;
async function handle(request: Request) {
  try {
    guard(request, 800044);
    const bytes = Buffer.from(await request.arrayBuffer());
    return Response.json(
      await transcribe(bytes, new URL(request.url).searchParams.get("locale")),
    );
  } catch (e) {
    return failure(e);
  }
}

export function POST(req: Request): Promise<Response> {
  return measure(() => handle(req), "");
}
