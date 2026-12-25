// This preview uses the same team's deployed API. No production key is copied.
// Only these three routes can be forwarded. Reject cross-origin posts locally.
const limits = { ask: 140000, story: 10000, transcribe: 800044 };
export const linked =
  process.env.WALK_USE_ECHOROOTS === "1" && !process.env.SARVAM_API_KEY?.trim();
export async function forward(req: Request, route: keyof typeof limits) {
  const origin = req.headers.get("origin");
  if (
    (origin && origin !== new URL(req.url).origin) ||
    req.headers.get("x-echo-request") !== "story"
  )
    return Response.json(
      { error: "Use Walk with Amma to send this request." },
      { status: 403 },
    );
  if (Number(req.headers.get("content-length")) > limits[route])
    return Response.json({ error: "File too large." }, { status: 413 });
  const body = await req.arrayBuffer();
  if (body.byteLength > limits[route])
    return Response.json({ error: "File too large." }, { status: 413 });
  const url = new URL("https://echoroots-eight.vercel.app/api/" + route);
  if (route === "transcribe")
    url.searchParams.set(
      "locale",
      new URL(req.url).searchParams.get("locale") || "",
    );
  const result = await fetch(url, {
    method: "POST",
    cache: "no-store",
    redirect: "error",
    headers: {
      "x-echo-request": "story",
      "content-type": route === "transcribe" ? "audio/wav" : "application/json",
    },
    body,
    signal: AbortSignal.timeout(route === "transcribe" ? 30000 : 55000),
  });
  return Response.json(await result.json(), {
    status: result.status,
    headers: { "Cache-Control": "no-store" },
  });
}
