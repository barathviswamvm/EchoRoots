import { issueSession } from "../../../../lib/session.mjs";
import { guard, Problem, failure } from "../../../../lib/sarvam.mjs";
import { miraPath, mira } from "../../../../lib/mira.mjs";
export const dynamic = "force-dynamic";
export const maxDuration = 20;
export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    if (
      url.pathname !== "/api/mira/" + miraPath ||
      url.searchParams.get("version") !== String(mira.version) ||
      url.searchParams.get("interaction_type") !== "call"
    )
      throw new Problem("Unknown session.", 404);
    guard(req, 0);
    const data = await issueSession();
    return Response.json(
      { url: data.url, reference_id: data.reference_id },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (e) {
    return failure(e);
  }
}
