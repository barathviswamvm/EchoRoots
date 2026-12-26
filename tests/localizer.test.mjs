import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { localizer } from "../lib/localizer.mjs";
import { scenes } from "../lib/minute.mjs";
const read = (path) =>
  JSON.parse(readFileSync(new URL("../lib/" + path, import.meta.url)));
const scripts = {
  ta: 0xb80,
  hi: 0x900,
  te: 0xc00,
  kn: 0xc80,
  ml: 0xd00,
  mr: 0x900,
  bn: 0x980,
  gu: 0xa80,
  pa: 0xa00,
  or: 0xb00,
};
const nav = ["Today", "Together", "Memories", "Garden", "Insights"];
const labels = [
  ...nav,
  "Record",
  "Amma mode",
  "Guided workout",
  "Today’s walk",
  "Weekly report",
  "Check your phone in 20 steps",
  "Start check",
  "View Cowork run",
  "Choose a chapter",
  "Original Tamil",
  "Walk with Amma in 60 seconds",
  ...scenes.flatMap((s) => [s.name, s.title]),
];
const other = read("parent-extra.json");
test("the guide languages include navigation, tour, step check and parent mode in their own scripts", () => {
  for (const [l, start] of Object.entries(scripts)) {
    const dict = read("ui/" + l + ".json");
    const copy = localizer(dict);
    const hasScript = (value) =>
      [...value].some(
        (c) => c.charCodeAt(0) >= start && c.charCodeAt(0) < start + 128,
      );
    assert.equal(new Set(nav.map(copy)).size, 5);
    for (const k of labels) {
      assert.ok(hasScript(copy(k)), l + " " + k + " " + copy(k));
      assert.doesNotMatch(copy(k), /^\d+[.)]\s/);
      for (const n of k.match(/\d+/g) || [])
        assert.ok(copy(k).includes(n), l + " " + k);
    }
    if (!["hi", "ta"].includes(l)) {
      assert.ok(Object.keys(other[l]).length > 40);
      for (const [key, value] of Object.entries(other[l]))
        assert.ok(hasScript(value), l + " " + key);
    }
  }
});
test("copy lookup preserves surrounding spaces and never substitutes within a sentence", () => {
  const copy = localizer({ Today: "आज", "My week": "मेरा सप्ताह" });
  assert.equal(copy(" Today "), " आज ");
  assert.equal(copy("My   week"), "मेरा सप्ताह");
  assert.equal(copy("Today is our day"), "Today is our day");
  assert.equal(copy("toString"), "toString");
  assert.equal(copy("Amma walked 500 steps"), "Amma walked 500 steps");
});
