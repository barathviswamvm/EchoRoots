import { linked, forward } from "../../../lib/walk-api";
import { guard, transcribe, failure } from "../../../lib/sarvam.mjs";
export const maxDuration = 35;
export async function POST(request: Request) {
  try {
    if (linked) return await forward(request, "transcribe");
    guard(request, 800044);
    const bytes = Buffer.from(await request.arrayBuffer());
    return Response.json(
      await transcribe(bytes, new URL(request.url).searchParams.get("locale")),
    );
  } catch (e) {
    return failure(e);
  }
}
