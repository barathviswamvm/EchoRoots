import { get, put, del, BlobPreconditionFailedError } from "@vercel/blob";
import { group, CircleError } from "../../../lib/group-server.mjs";
export const preferredRegion = "bom1";
const key = (bucket: string, id: string) =>
  (bucket === "pair" ? "walks" : bucket) + "/" + id + ".json";
const storage = {
  async read(bucket: string, id: string) {
    const v = await get(key(bucket, id), {
      access: "private",
      useCache: false,
    });
    if (!v || v.statusCode !== 200) return null;
    return { data: await new Response(v.stream).json(), version: v.blob.etag };
  },
  async write(
    bucket: string,
    id: string,
    data: unknown,
    version: string | null,
    days: number,
  ) {
    await put(key(bucket, id), JSON.stringify(data), {
      access: "private",
      contentType: "application/json",
      addRandomSuffix: false,
      ttlDays: days,
      ...(version ? { ifMatch: version, allowOverwrite: true } : {}),
    });
  },
  async remove(bucket: string, id: string, version: string) {
    await del(key(bucket, id), { ifMatch: version });
  },
};
type TestRows = Map<string, { data: unknown; version: string }>;
const local = ((
  globalThis as typeof globalThis & { ammaTestGroups?: TestRows }
).ammaTestGroups ??= new Map());
const memory = {
  async read(bucket: string, id: string) {
    if (bucket === "pair")
      return structuredClone(
        (
          globalThis as typeof globalThis & { ammaTestPairs?: TestRows }
        ).ammaTestPairs?.get(id),
      );
    return structuredClone(local.get(key(bucket, id)));
  },
  async write(
    bucket: string,
    id: string,
    data: unknown,
    version: string | null,
    days: number,
  ) {
    if ((local.get(key(bucket, id))?.version ?? null) !== (version ?? null))
      throw new CircleError("Try again.", 409);
    local.set(key(bucket, id), {
      data: structuredClone(data),
      version: crypto.randomUUID(),
    });
  },
  async remove(bucket: string, id: string, version: string) {
    local.delete(key(bucket, id));
  },
};
const rates = new Map<string, { n: number; until: number }>();
function limit(req: Request, op: string) {
  const now = Date.now();
  for (const [k, v] of rates) if (now >= v.until) rates.delete(k);
  const type =
    op === "host" ? "host" : op === "cheer" || op === "mark" ? "cheer" : "sync";
  const id =
    type +
    ":" +
    (req.headers.get("x-vercel-forwarded-for") ||
      req.headers.get("x-real-ip") ||
      "local");
  const item = rates.get(id) || { n: 0, until: now + 600000 };
  if (rates.size > 3000 || ++item.n > { host: 10, cheer: 30, sync: 640 }[type])
    throw new CircleError("Please retry in ten minutes.", 429);
  rates.set(id, item);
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
    if (Number(req.headers.get("content-length")) > 381000)
      return reply({ error: "Try a shorter cheer." }, 413);
    const raw = await req.text();
    if (raw.length > 381000)
      return reply({ error: "Try a shorter cheer." }, 413);
    const data = JSON.parse(raw);
    limit(req, data?.op);
    const test = !process.env.VERCEL && process.env.LOCAL_PAIR_TEST === "1";
    if (!test && !process.env.BLOB_READ_WRITE_TOKEN)
      return reply({ error: "Family sync is unavailable." }, 503);
    for (let i = 0; i < 3; i++) {
      try {
        return reply(await group(data, test ? memory : storage));
      } catch (e) {
        if (!(e instanceof BlobPreconditionFailedError) || i === 2) throw e;
      }
    }
  } catch (e) {
    if (e instanceof CircleError) return reply({ error: e.message }, e.status);
    if (e instanceof SyntaxError)
      return reply({ error: "Check your invitation." }, 400);
    if (e instanceof BlobPreconditionFailedError)
      return reply({ error: "Someone just synced. Please try again." }, 409);
  }
  return reply(
    { error: "Couldn’t sync. Check your connection and retry." },
    503,
  );
}
