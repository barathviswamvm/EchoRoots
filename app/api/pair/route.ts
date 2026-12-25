import { get, put, del, BlobPreconditionFailedError } from "@vercel/blob";
import { pair, PairError } from "../../../lib/pair-server.mjs";
export const preferredRegion = "bom1";
const key = (id: string) => "walks/" + id + ".json";
const storage = {
  async read(id: string) {
    const value = await get(key(id), { access: "private", useCache: false });
    if (!value || value.statusCode !== 200) return null;
    return {
      data: await new Response(value.stream).json(),
      version: value.blob.etag,
    };
  },
  async write(id: string, data: unknown, version: string | null, days: number) {
    await put(key(id), JSON.stringify(data), {
      access: "private",
      contentType: "application/json",
      addRandomSuffix: false,
      ttlDays: days,
      ...(version ? { ifMatch: version, allowOverwrite: true } : {}),
    });
  },
  async remove(id: string, version?: string) {
    await del(key(id), version ? { ifMatch: version } : {});
  },
};
// Opt-in, disposable local test double. Never use it on Vercel.
const local = ((
  globalThis as typeof globalThis & {
    ammaTestPairs?: Map<string, { data: unknown; version: string }>;
  }
).ammaTestPairs ??= new Map());
const memory = {
  async read(id: string) {
    return structuredClone(local.get(id));
  },
  async write(id: string, data: unknown, version: string | null) {
    if ((local.get(id)?.version ?? null) !== version)
      throw new PairError("Refresh and try again.", 409);
    local.set(id, {
      data: structuredClone(data),
      version: crypto.randomUUID(),
    });
  },
  async remove(id: string) {
    local.delete(id);
  },
};
const requests = new Map<string, { until: number; count: number }>();
function limit(req: Request, action: string) {
  const now = Date.now();
  for (const [id, row] of requests) if (row.until <= now) requests.delete(id);
  const type =
    action === "create" ? "create" : action === "send" ? "send" : "sync";
  const id =
    type +
    ":" +
    (req.headers.get("x-vercel-forwarded-for") ||
      req.headers.get("x-real-ip") ||
      "local");
  const r = requests.get(id) || { count: 0, until: now + 600000 };
  requests.set(id, r);
  if (
    ++r.count > { create: 8, send: 24, sync: 450 }[type] ||
    requests.size > 3000
  )
    throw new PairError("Please try again in ten minutes.", 429);
}
export async function POST(req: Request) {
  const reply = (body: unknown, status = 200) =>
    Response.json(body, {
      status,
      headers: { "Cache-Control": "private, no-store" },
    });
  try {
    if (
      req.headers.get("x-echo-request") !== "family" ||
      req.headers.get("origin") !== new URL(req.url).origin ||
      req.headers.get("content-type") !== "application/json"
    )
      return reply({ error: "Use Walk with Amma to connect." }, 403);
    if (Number(req.headers.get("content-length")) > 1660000)
      return reply({ error: "Choose a shorter story." }, 413);
    const raw = await req.text();
    if (raw.length > 1660000)
      return reply({ error: "Choose a shorter story." }, 413);
    const data = JSON.parse(raw);
    limit(req, data?.op);
    const demo = !process.env.VERCEL && process.env.LOCAL_PAIR_TEST === "1";
    if (!demo && !process.env.BLOB_READ_WRITE_TOKEN)
      return reply(
        { error: "Pairing is unavailable. Try a relay file instead." },
        503,
      );
    return reply(await pair(data, demo ? memory : storage));
  } catch (e) {
    if (e instanceof PairError) return reply({ error: e.message }, e.status);
    if (e instanceof SyntaxError)
      return reply({ error: "Check the invitation." }, 400);
    if (e instanceof BlobPreconditionFailedError)
      return reply({ error: "Your partner just synced. Please retry." }, 409);
    console.error(
      "Family storage failed",
      e instanceof Error ? e.name : "unknown",
    );
    return reply(
      { error: "Couldn’t sync. Check your connection and try again." },
      503,
    );
  }
}
