import { guard, enrich, failure } from "../../../lib/sarvam.mjs";
export const maxDuration = 60;
export async function POST(request: Request) {
  try {
    guard(request, 10000);
    return Response.json(await enrich(await request.json()));
  } catch (e) {
    return failure(e);
  }
}
