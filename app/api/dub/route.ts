import { guard, Problem, failure } from "../../../lib/sarvam.mjs";
import { createDub, checkDub } from "../../../lib/studio.mjs";
export const maxDuration = 50;
const headers = { "Cache-Control": "private, no-store" };
export async function POST(req: Request) {
  try {
    const type = req.headers.get("content-type")?.split(";")[0];
    const params = new URL(req.url).searchParams;
    if (type === "audio/wav") {
      guard(req, 800044, "dub");
      const result = await createDub(
        Buffer.from(await req.arrayBuffer()),
        params.get("from"),
        params.get("to"),
        req.headers.get("x-dub-permission") === "granted",
      );
      return Response.json(result, { headers });
    }
    if (type !== "text/plain")
      throw new Problem("Use a recording or translation ticket.");
    guard(req, 512, "poll");
    const token = await req.text();
    if (token.length > 512) throw new Problem("Invalid ticket.");
    const result = await checkDub(token);
    if (Buffer.isBuffer(result))
      return new Response(new Uint8Array(result), {
        headers: { ...headers, "Content-Type": "audio/wav" },
      });
    return Response.json(result, { headers, status: 202 });
  } catch (e) {
    return failure(e);
  }
}
