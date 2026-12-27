import { measure } from "../../../lib/measurement.mjs";
import { guard, failure, Problem } from "../../../lib/sarvam.mjs";
import { conversationTurn } from "../../../lib/conversation-turn.mjs";

export const maxDuration = 30;

export function POST(request: Request): Promise<Response> {
  return measure(async () => {
    try {
      guard(request, 8192, "conversation");
      const bytes = await request.arrayBuffer();
      if (bytes.byteLength > 8192)
        throw new Problem("Short messages only.", 413);
      let body;
      try {
        body = JSON.parse(new TextDecoder().decode(bytes));
      } catch {
        throw new Problem("Invalid message.");
      }
      return Response.json(await conversationTurn(body), {
        headers: { "Cache-Control": "no-store" },
      });
    } catch (error) {
      return failure(error);
    }
  });
}
