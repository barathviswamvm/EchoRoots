import { measure } from "../../../lib/measurement.mjs";
import { guard, enrich, failure } from "../../../lib/sarvam.mjs";
export const maxDuration = 60;
async function handle(request: Request) {
  try {
    guard(request, 10000);
    return Response.json(await enrich(await request.json()));
  } catch (e) {
    return failure(e);
  }
}

export function POST(req: Request): Promise<Response> {
  return measure(() => handle(req), "");
}
