import { createHash, randomBytes } from "node:crypto";
import { z } from "zod";

const minute = 60000,
  day = 1440 * minute;
const hash = (x) => createHash("sha256").update(x).digest("hex");
const random = () => randomBytes(24).toString("hex");
const id = z.string().regex(/^[0-9a-f]{48}$/);
const sealed = (max) =>
  z
    .string()
    .min(40)
    .max(max)
    .regex(/^[A-Za-z0-9+/]+=*$/);
const request = z.strictObject({
  op: z.enum([
    "create",
    "join",
    "approve",
    "sync",
    "send",
    "download",
    "ack",
    "leave",
  ]),
  token: id,
  room: id.optional(),
  invite: id.optional(),
  profile: sealed(2200).optional(),
  voice: sealed(1650000).optional(),
  message: id.optional(),
});
export class PairError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}
const requireThat = (ok, msg = "Check the invitation.", code = 400) => {
  if (!ok) throw new PairError(msg, code);
};

// The database stores device token digests, encrypted profiles and opaque references.
// Writes use each record's version so simultaneous joins cannot both succeed.
export async function pair(input, store, now = Date.now()) {
  const parsed = request.safeParse(input);
  requireThat(parsed.success);
  const { op, token, room, invite, profile, voice, message } = parsed.data;
  const member = hash(token);
  if (op === "create") {
    requireThat(invite && invite !== token);
    const key = random();
    await store.write(
      key,
      {
        created: now,
        expires: now + 15 * minute,
        owner: member,
        invite: hash(invite),
        profiles: {},
        notes: {},
      },
      null,
      1,
    );
    return { room: key, status: "waiting", expires: now + 15 * minute };
  }
  requireThat(room);
  const current = await store.read(room);
  requireThat(
    current && current.data.expires > now,
    "This walk has ended or the invitation expired.",
    410,
  );
  const { data, version } = current;
  const days = () => Math.max(1, Math.ceil((data.expires - now) / day));
  const write = () => store.write(room, data, version, days());
  if (op === "join" && member !== data.guest) {
    requireThat(
      !data.guest &&
        invite &&
        data.invite === hash(invite) &&
        member !== data.owner,
      "This invitation has already been used or is invalid.",
      403,
    );
    data.guest = member;
    delete data.invite;
    data.code = randomBytes(3).toString("hex").toUpperCase();
    await write();
  }
  const me =
    member === data.owner ? "owner" : member === data.guest ? "guest" : null;
  requireThat(me, "This device isn't connected.", 403);
  const other = me === "owner" ? "guest" : "owner";
  if (op === "leave") {
    await store.remove(room, version);
    await Promise.allSettled(
      Object.values(data.notes).map((n) => store.remove(n)),
    );
    return { status: "ended" };
  }
  if (op === "approve") {
    requireThat(
      me === "owner" && data.guest && !data.active,
      "Only the inviter can approve this device.",
      403,
    );
    data.active = true;
    data.expires = now + 30 * day;
    delete data.code;
    await write();
  }
  if (!data.active) {
    requireThat(
      ["join", "sync"].includes(op),
      "Both walkers need to connect first.",
      403,
    );
    return {
      status: data.guest ? "confirm" : "waiting",
      code: data.code,
      expires: data.expires,
    };
  }
  const incoming = data.notes[other];
  if (op === "send") {
    requireThat(voice && !data.notes[me], "A note is already on its way.", 409);
    const key = random();
    await store.write(key, { voice }, null, days());
    data.notes[me] = key;
    try {
      await write();
    } catch (err) {
      await store.remove(key);
      throw err;
    }
  } else if (op === "download") {
    requireThat(
      incoming && message === incoming,
      "This note is no longer available.",
      409,
    );
    const file = await store.read(incoming);
    requireThat(file, "This note has expired.", 410);
    return { voice: file.data.voice };
  } else if (op === "ack" && incoming && incoming === message) {
    delete data.notes[other];
    await write();
    await store.remove(incoming);
  } else if (op === "sync" && profile && data.profiles[me] !== profile) {
    data.profiles[me] = profile;
    await write();
  }
  return {
    status: "active",
    profile: data.profiles[other],
    inbox: data.notes[other],
    pending: !!data.notes[me],
    expires: data.expires,
  };
}
