import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { elapsed, readClock, clockKey } from "../lib/solo-clock.mjs";
const entries = JSON.parse(
  readFileSync(new URL("../lib/orientation.json", import.meta.url)),
);
test("elapsed time survives suspension and freezes on finish without step credit", () => {
  const start = Date.UTC(2026, 11, 27, 23, 58);
  const timer = readClock(JSON.stringify({ start, end: null, steps: 500 }));
  assert.deepEqual(timer, { start, end: null });
  assert.equal(elapsed(timer, start + 3654000), "01:00:54");
  assert.equal(elapsed(timer, start - 50), "00:00:00");
  assert.equal(
    elapsed({ ...timer, end: start + 2000 }, start + 8000),
    "00:00:02",
  );
  assert.notEqual(clockKey, "amma:steps:v1");
});
test("the solo timer ignores damaged or reversed intervals", () => {
  for (const value of [
    null,
    "{",
    "{}",
    '{"start":3,"end":2}',
    '{"start":"1","end":null}',
    '{"start":0,"end":3}',
  ])
    assert.equal(readClock(value), null);
});
test("every locale has a halfway invitation, timing guidance and the nine recorded guides", () => {
  assert.equal(Object.keys(entries).length, 11);
  for (const [code, labels] of Object.entries(entries)) {
    assert.deepEqual(
      Object.keys(labels).sort(),
      Object.keys(entries.en).sort(),
    );
    for (const text of Object.values(labels)) {
      assert(text.trim().length);
      if (code !== "en") assert.match(text, /[\u0900-\u0d7f]/u);
    }
    for (const page of [
      "walk",
      "together",
      "journal",
      "ask",
      "studio",
      "garden",
      "insights",
      "relay",
      "amma",
    ]) {
      const file = new URL(
        "../public/guide/" + code + "-" + page + ".mp4",
        import.meta.url,
      );
      assert(statSync(file).size > 10000);
    }
  }
});
