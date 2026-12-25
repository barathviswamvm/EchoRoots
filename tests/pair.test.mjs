import { test } from "node:test";
import assert from "node:assert/strict";
import { pair } from "../lib/pair-server.mjs";
import { seal, unseal, random, parseLink } from "../lib/pair-client.mjs";
import { measure, elapsed } from "../lib/measurement.mjs";
async function room() {
  const db = new Map(),
    store = {
      async read(i) {
        return structuredClone(db.get(i));
      },
      async write(id, data, version, days) {
        assert.equal(db.get(id)?.version ?? null, version);
        db.set(id, { data: structuredClone(data), version: random(), days });
      },
      async remove(id) {
        db.delete(id);
      },
    };
  const key = random(32),
    token = random(),
    invite = random();
  const { room } = await pair({ op: "create", invite, token }, store, 0);
  const host = { token, room },
    guest = { room, token: random() };
  const run = (op, d = host, at = 1) => pair({ op, ...d }, store, at);
  const join = () => run("join", { ...guest, invite });
  return { db, key, host, guest, invite, run, join };
}
test("Private link has an exact shape and expires after fifteen minutes", async () => {
  const { host, guest, key, run, invite } = await room();
  const link = "#pair=" + host.room + "." + invite + "." + key;
  assert.equal(parseLink(link).key, key);
  assert.equal(parseLink(link + "."), null);
  await assert.rejects(run("join", { ...guest, invite }, 900000), {
    status: 410,
  });
});
test("Single use invite, device confirmation, permissions and no keys stored on server", async () => {
  const { host, guest, invite, run, join, db } = await room();
  const { code } = await join();
  assert.equal((await run("sync")).code, code);
  assert(!JSON.stringify([...db]).includes(invite));
  assert(!JSON.stringify([...db]).includes(host.token));
  await assert.rejects(run("join", { ...guest, invite, token: random() }), {
    status: 403,
  });
  await assert.rejects(run("approve", guest), { status: 403 });
  await assert.rejects(run("send", { ...guest, voice: random() }), {
    status: 403,
  });
  await run("approve");
  await assert.rejects(run("sync", { ...host, token: random() }), {
    status: 403,
  });
  await assert.rejects(run("sync", host, 31 * 86400000), { status: 410 });
});
test("Profile and note encryption bind messages to a pair, direction and purpose", async () => {
  const { host, key, run, join, guest } = await room();
  const session = { ...host, key };
  await join();
  await run("approve");
  const profile = await seal(session, "owner:profile", '{"steps":500}');
  await run("sync", { ...host, profile });
  assert.equal((await run("sync", guest)).profile, profile);
  assert.equal(
    await unseal(session, "owner:profile", profile),
    '{"steps":500}',
  );
  await assert.rejects(unseal(session, "owner:story", profile));
  await assert.rejects(
    unseal({ ...session, key: random(32) }, "owner:profile", profile),
  );
});
test("Queued messages go only to the other device and are removed after delivery or disconnect", async () => {
  const { host, key, run, join, guest, db } = await room();
  await join();
  await run("approve");
  const voice = await seal({ ...host, key }, "owner:story", "fictional note");
  await run("send", { ...host, voice });
  await assert.rejects(run("send", { ...host, voice }), { status: 409 });
  const message = (await run("sync", guest)).inbox;
  await assert.rejects(run("download", { ...host, message }));
  assert.equal((await run("download", { ...guest, message })).voice, voice);
  await run("ack", { ...guest, message });
  assert.equal(db.size, 1);
  await run("send", { ...guest, voice });
  await run("leave");
  assert.equal(db.size, 0);
  await assert.rejects(run("sync", guest), { status: 410 });
});
test("Measured call receipts remain scoped to one operation", async () => {
  await Promise.all(
    ["Mayura", "Saaras"].map(async (service) => {
      const r = await measure(async () => {
        const t = performance.now();
        await new Promise((resolve) => setTimeout(resolve, 3));
        elapsed(service, t);
        return Response.json({});
      });
      const receipt = JSON.parse(r.headers.get("X-Walk-Operations"));
      assert.equal(receipt.length, 1);
      assert.equal(receipt[0].service, service);
    }),
  );
});
