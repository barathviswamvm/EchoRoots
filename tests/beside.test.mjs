import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { random } from "../lib/pair-client.mjs";
import { group } from "../lib/group-server.mjs";
import {
  placeMarker,
  progress,
  available,
  threshold,
  packMarker,
  readMarker,
  readClip,
} from "../lib/beside.mjs";

test("two different goals reach the same fraction without rounding down", () => {
  const point = placeMarker("2026-12-26", 175, 350, false);
  assert.equal(threshold(point, 1500), 750);
  assert.equal(available(point, "2026-12-26", 749, 1500), false);
  assert.equal(available(point, "2026-12-26", 750, 1500), true);
  assert.equal(threshold(point, 351), 176);
  assert.equal(progress(350, 350), progress(1500, 1500));
  assert.equal(progress(499, 350), 1);
  assert.throws(() => placeMarker("2026-12-26", 0, 350, false));
});
test("tomorrow is a local calendar date even across years", () => {
  const point = placeMarker("2026-12-31", 500, 350, true);
  assert.equal(point.from, "2027-01-01");
  assert.equal(available(point, "2026-12-31", 1000, 350), false);
  assert.equal(available(point, "2027-01-01", 349, 350), false);
  assert.equal(available(point, "2027-01-01", 350, 350), true);
});
test("approved pair can privately leave four timed notes, including a next-day reply", async () => {
  const map = new Map(),
    room = random(),
    key = random(32),
    store = {
      async read(b, k) {
        return map.get(b + k);
      },
      async write(b, k, data, v, days) {
        assert.equal(map.get(b + k)?.version ?? null, v ?? null);
        map.set(b + k, { data, version: random(), days });
      },
    };
  const day = 86400000;
  const a = { token: random(), role: "owner", room, key },
    b = { token: random(), role: "guest", room, key };
  const hash = (d) => createHash("sha256").update(d.token).digest("hex");
  map.set("pair" + room, {
    data: { active: true, expires: 30 * day, owner: hash(a), guest: hash(b) },
  });
  const op = (d, action, extra = {}, now = 0) =>
    group({ token: d.token, room, op: action, ...extra }, store, now);
  const clip = "UklGRQQQ",
    point = placeMarker("2026-12-26", 175, 350, true);
  const payload = await packMarker(a, random(), point, clip);
  await op(a, "mark", payload);
  await op(a, "mark", payload);
  assert.equal((await op(a, "markers")).rows.length, 0);
  const rows = (await op(b, "markers")).rows;
  assert.equal(rows.length, 1);
  assert.equal(rows[0].expires, 2 * day);
  assert.ok(!Object.hasOwn(rows[0], "ref"));
  assert.equal(map.get("marks" + room + "-owner").days, 2);
  const blob = [...map.keys()].find((k) => k.startsWith("beside"));
  assert.equal(map.get(blob).days, 2);
  await assert.rejects(op(b, "hear", { message: payload.message }, 2 * day), {
    status: 404,
  });
  assert.equal((await readMarker(b, rows[0])).from, "2026-12-27");
  assert.ok(!JSON.stringify([...map.values()]).includes("2026-12-27"));
  assert.ok(!JSON.stringify([...map.values()]).includes(clip));
  const voice = (await op(b, "hear", { message: payload.message })).voice;
  assert.equal(await readClip(b, payload.message, voice), clip);
  await assert.rejects(readClip(b, random(), voice));
  await assert.rejects(op({ token: random() }, "markers"), { status: 403 });
  await assert.rejects(op(a, "hear", { message: payload.message }), {
    status: 404,
  });
  await op(b, "mark", await packMarker(b, random(), point, clip));
  assert.equal((await op(a, "markers")).rows.length, 1);
  for (let n = 0; n < 4; n++)
    await op(a, "mark", await packMarker(a, random(), point, clip));
  assert.equal((await op(b, "markers")).rows.length, 4);
  await assert.rejects(op(b, "hear", { message: payload.message }), {
    status: 404,
  });
  assert.equal((await op(b, "markers", {}, 2 * day)).rows.length, 0);
  const late = await packMarker(a, random(), point, clip);
  await op(a, "mark", late, 30 * day - 5000);
  const last = (await op(b, "markers", {}, 30 * day - 4000)).rows;
  assert.equal(last.length, 1);
  assert.equal(last[0].expires, 30 * day);
  assert.equal(map.get("marks" + room + "-owner").days, 1);
  await assert.rejects(op(b, "hear", { message: late.message }, 30 * day), {
    status: 410,
  });
  map.delete("pair" + room);
  await assert.rejects(
    op(b, "hear", { message: late.message }, 30 * day - 3000),
    { status: 410 },
  );
  await assert.rejects(op(b, "markers"), { status: 410 });
});
test("Walk Beside Me includes every label across all 11 app languages", () => {
  const copy = JSON.parse(
    readFileSync(new URL("../lib/beside-copy.json", import.meta.url)),
  );
  for (const code of [
    "en",
    "ta",
    "te",
    "hi",
    "bn",
    "mr",
    "pa",
    "or",
    "kn",
    "ml",
    "gu",
  ]) {
    assert.deepEqual(Object.keys(copy[code]), Object.keys(copy.en));
    if (code !== "en")
      for (const item of Object.values(copy[code]))
        assert.match(item, /[\u0900-\u0dff]/);
  }
});
