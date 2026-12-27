import { createHash, randomBytes } from "node:crypto";
import { z } from "zod";

const day = 86400000;
const digest = (value) => createHash("sha256").update(value).digest("hex");
const id = () => randomBytes(24).toString("hex");
const secret = z.string().regex(/^[0-9a-f]{48}$/);
const envelope = (max) =>
  z
    .string()
    .min(40)
    .max(max)
    .regex(/^[A-Za-z0-9+/]+=*$/);
const op = z.strictObject({
  op: z.enum([
    "host",
    "invite",
    "join",
    "sync",
    "leave",
    "live",
    "cheer",
    "listen",
    "mark",
    "markers",
    "hear",
  ]),
  token: secret,
  message: secret.optional(),
  room: secret.optional(),
  invite: secret.optional(),
  profile: envelope(720).optional(),
  journey: envelope(1024).nullable().optional(),
  joinJourney: z.literal(true).optional(),
  voice: envelope(380000).optional(),
});
export class CircleError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}
function need(test, message = "Check the invitation.", status = 400) {
  if (!test) throw new CircleError(message, status);
}

// Pair approval remains authoritative on every request. Only opaque, encrypted audio
// is stored separately. The app never puts a cheer in a marathon or a story relay.
async function cheer({ room, token, op, voice }, store, now) {
  const doc = await store.read("pair", room);
  const pair = doc?.data,
    member = digest(token);
  need(pair?.active && now < pair.expires, "This walk has ended.", 410);
  const role =
    member === pair.owner ? "owner" : member === pair.guest ? "guest" : null;
  need(role, "Check your pairing.", 403);
  const other = role === "owner" ? "guest" : "owner";
  const target = op === "cheer" ? role : other;
  const key = room + "-" + target;
  const current = await store.read("cheers", key);
  const data = current?.data;
  if (op === "cheer") {
    need(voice);
    await store.write(
      "cheers",
      key,
      { voice, created: now, expires: Math.min(pair.expires, now + day) },
      current?.version,
      1,
    );
    return { sent: true };
  }
  if (!data || data.expires <= now) return { created: 0 };
  return {
    created: data.created,
    ...(op === "listen" ? { voice: data.voice } : {}),
  };
}
// A walker can leave several short messages for a different time of day.
// The index contains opaque pointers and sealed envelopes. Polling it never
// downloads audio, and discovering a pointer requires an active pairing.
async function markers(
  { room, token, op, voice, profile, message },
  store,
  now,
) {
  const pair = (await store.read("pair", room))?.data;
  need(pair?.active && now < pair.expires, "This walk has ended.", 410);
  const member = digest(token);
  const me =
    member === pair.owner ? "owner" : member === pair.guest ? "guest" : null;
  need(me, "Check your pairing.", 403);
  const author = op === "mark" ? me : me === "owner" ? "guest" : "owner";
  const key = room + "-" + author;
  const index = await store.read("marks", key);
  const rows = (index?.data.rows || []).filter((row) => row.expires > now);
  if (op === "markers")
    return {
      rows: rows.map(({ message, profile, expires }) => ({
        message,
        profile,
        expires,
      })),
    };
  if (op === "hear") {
    const record = rows.find((row) => row.message === message);
    need(record, "This note has expired.", 404);
    const file = await store.read("beside", record.ref);
    need(file, "This note has expired.", 404);
    return { voice: file.data.voice };
  }
  need(profile && voice && message);
  // A repeated send after a lost response should not evict a previous marker.
  if (rows.some((row) => row.message === message)) return { sent: true };
  const expires = Math.min(pair.expires, now + 2 * day);
  const ttl = Math.max(1, Math.ceil((expires - now) / day));
  // Each attempt gets a fresh pointer, so a conditional index-write retry
  // cannot collide with the previous upload. Orphan blobs keep the same TTL.
  const ref = id();
  await store.write("beside", ref, { voice }, null, ttl);
  await store.write(
    "marks",
    key,
    {
      rows: [...rows.slice(-3), { message, profile, expires, ref }],
    },
    index?.version,
    ttl,
  );
  return { sent: true };
}
export async function group(input, store, now = Date.now()) {
  const parsed = op.safeParse(input);
  need(parsed.success);
  const { op: action, token, room, invite, profile } = parsed.data;
  const auth = digest(token);
  if (action === "host") {
    need(profile);
    const room = id(),
      expires = now + 30 * day;
    const data = { owner: auth, expires, people: [{ hash: auth, profile }] };
    await store.write("circles", room, data, null, 30);
    return { room, expires, profiles: [profile] };
  }
  need(room);
  if (["mark", "markers", "hear"].includes(action))
    return markers(parsed.data, store, now);
  if (["live", "cheer", "listen"].includes(action))
    return cheer(parsed.data, store, now);
  const current = await store.read("circles", room);
  need(
    current && current.data.expires > now,
    "The family marathon has ended.",
    410,
  );
  const { version, data } = current;
  const save = () =>
    store.write(
      "circles",
      room,
      data,
      version,
      Math.max(1, Math.ceil((data.expires - now) / day)),
    );
  const member = data.people.find((x) => x.hash === auth);
  if (action === "join" && !member) {
    need(
      profile && invite && data.ticket === digest(invite) && data.until > now,
      "Invite used or expired. Ask for a new one.",
      403,
    );
    need(data.people.length < 8, "This marathon is full.", 409);
    data.people.push({ hash: auth, profile });
    delete data.ticket;
    delete data.until;
    await save();
  } else {
    need(member, "You are no longer in this marathon.", 403);
    if (action === "leave") {
      if (data.owner === auth) await store.remove("circles", room, version);
      else {
        data.people = data.people.filter((x) => x.hash !== auth);
        await save();
      }
      return { left: true };
    }
    if (action === "invite") {
      need(
        data.owner === auth && invite,
        "Only your host can invite someone.",
        403,
      );
      need(data.people.length < 8, "This marathon is full.", 409);
      data.ticket = digest(invite);
      data.until = Math.min(now + 900000, data.expires);
      await save();
    }
    const trail = parsed.data.journey;
    if (
      action === "sync" &&
      ((profile && profile !== member.profile) || trail !== undefined)
    ) {
      if (profile) member.profile = profile;
      if (trail === null) delete member.journey;
      // A stale tab polling after another tab withdrew cannot opt back in.
      else if (trail && (member.journey || parsed.data.joinJourney))
        member.journey = trail;
      await save();
    }
  }
  // Member credentials, digests and invite hashes never leave storage.
  return {
    profiles: data.people.map((person) => person.profile),
    journeys: data.people.map((person) => person.journey ?? null),
    mine: data.people.findIndex((person) => person.hash === auth),
    expires: data.expires,
    until: data.until,
  };
}
