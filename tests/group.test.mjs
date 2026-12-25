import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { group } from "../lib/group-server.mjs";
import { circleLink, marathon, meeting } from "../lib/group.mjs";
import { seal, unseal, random } from "../lib/pair-client.mjs";
const makeStore = () => {
  const rows = new Map();
  return {
    rows,
    async read(b, k) {
      return structuredClone(rows.get(b + k));
    },
    async write(b, k, data, v, days) {
      assert.equal(rows.get(b + k)?.version ?? null, v ?? null);
      rows.set(b + k, { data: structuredClone(data), version: random(), days });
    },
    async remove(b, k, v) {
      assert.equal(rows.get(b + k)?.version, v);
      rows.delete(b + k);
    },
  };
};
const key = random(32),
  ctx = { key, room: "circle" };
const profile = async (name, steps = 0) =>
  seal(ctx, "progress", JSON.stringify({ name, steps }));
const begin = async () => {
  const store = makeStore(),
    token = random();
  const { room } = await group(
    { op: "host", profile: await profile("Amma"), token },
    store,
    0,
  );
  return { store, token, room };
};
test("a circle link keeps its secret in a well-formed fragment", () => {
  const room = random(),
    invite = random();
  assert.deepEqual(circleLink("#circle=" + [room, invite, key].join(".")), {
    room,
    invite,
    key,
  });
  for (const h of [
    "#pair=" + [room, invite, key].join("."),
    "#circle=bad",
    "#circle=" + [room, invite, key, "extra"].join("."),
  ])
    assert.equal(circleLink(h), null);
});
test("an eight-person marathon uses private, single-use, host-only invitations", async () => {
  const { store, room, token } = await begin();
  const guest = random();
  let snapshot;
  for (let i = 0; i < 7; i++) {
    const invite = random();
    await group({ op: "invite", room, token, invite }, store, 5);
    const p = await profile("Anu " + i, i * 100);
    snapshot = await group(
      {
        op: "join",
        room,
        token: i === 0 ? guest : random(),
        invite,
        profile: p,
      },
      store,
      6,
    );
    assert.equal(snapshot.profiles.length, i + 2);
    await assert.rejects(
      group(
        { op: "join", room, token: random(), invite, profile: p },
        store,
        8,
      ),
      { status: 403 },
    );
    await assert.rejects(
      group({ op: "invite", room, token: guest, invite }, store, 8),
      { status: 403 },
    );
  }
  assert(!JSON.stringify([...store.rows]).includes("Amma"));
  assert(!JSON.stringify(snapshot).includes(token));
  await assert.rejects(
    group({ op: "invite", room, token, invite: random() }, store, 9),
    { status: 409 },
  );
  snapshot = await group(
    { op: "sync", room, token: guest, profile: await profile("Anu", 200) },
    store,
    9,
  );
  const p = JSON.parse(await unseal(ctx, "progress", snapshot.profiles[1]));
  assert.equal(p.steps, 200);
  await group({ op: "leave", room, token: guest }, store, 12);
  await assert.rejects(group({ op: "sync", room, token: guest }, store, 13), {
    status: 403,
  });
  assert.equal(
    (await group({ op: "sync", room, token }, store, 14)).profiles.length,
    7,
  );
  await group({ op: "leave", room, token }, store, 15);
  assert.equal(store.rows.size, 0);
});
test("expired and replaced invites fail, room expires after 30 days", async () => {
  const { store, room, token } = await begin();
  const x = random(),
    y = random();
  for (const invite of [x, y])
    await group({ op: "invite", room, token, invite }, store, 1);
  const join = {
    op: "join",
    room,
    token: random(),
    profile: await profile("Anu"),
  };
  await assert.rejects(group({ ...join, invite: x }, store, 2), {
    status: 403,
  });
  await assert.rejects(group({ ...join, invite: y }, store, 900001), {
    status: 403,
  });
  await assert.rejects(
    group({ op: "sync", room, token }, store, 30 * 86400000),
    { status: 410 },
  );
});
test("only active pair can exchange latest encrypted cheer, expires within a day", async () => {
  const store = makeStore(),
    room = random(),
    a = random(),
    b = random(),
    hash = (t) => createHash("sha256").update(t).digest("hex");
  const data = {
    active: true,
    owner: hash(a),
    guest: hash(b),
    expires: 30 * 86400000,
  };
  await store.write("pair", room, data, null, 30);
  const voice = await seal({ room, key }, "cheer:owner", "audio sample");
  await group({ op: "cheer", room, token: a, voice }, store, 100);
  const read = { op: "listen", room, token: b };
  assert.deepEqual(await group({ ...read, op: "live" }, store, 101), {
    created: 100,
  });
  assert.equal((await group(read, store, 101)).voice, voice);
  assert.equal((await group({ ...read, token: a }, store, 101)).created, 0);
  await assert.rejects(group({ ...read, token: random() }, store, 102), {
    status: 403,
  });
  assert.equal((await group(read, store, 86400100)).created, 0);
  store.rows.clear();
  await assert.rejects(group(read, store, 105), { status: 410 });
});
test("distance and meeting are based on actual contributions, with a finish cap", () => {
  const a = marathon([
    { name: "A", steps: 500 },
    { name: "B", steps: 500 },
  ]);
  assert.equal(a.km, 0.7);
  assert.deepEqual(meeting(300, 510), [0.6, 1]);
  assert.equal(marathon([{ name: "A", steps: 60279 }]).progress, 1);
  assert.throws(() => marathon([{ name: "B", steps: -1 }]));
});
