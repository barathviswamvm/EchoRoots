import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  passages,
  validStops,
  routeSteps,
  localStops,
} from "../lib/childhood.mjs";
import { selectionPlan, readSelection } from "../lib/childhood-selection.mjs";
const words = [
  { text: "வீடு.", start: 0.1, end: 0.5 },
  { text: "School", start: 0.7, end: 1.2 },
  { text: "gate", start: 1.3, end: 2 },
  { text: "घर।", start: 3, end: 4 },
];
test("Childhood preserves actual source words, times, pauses and sentence endings", () => {
  assert.deepEqual(passages(words), [
    { text: "வீடு.", start: 0.1, end: 0.5 },
    { text: "School gate", start: 0.7, end: 2 },
    { text: "घर।", start: 3, end: 4 },
  ]);
  for (const start of [-1, NaN, 5, Infinity])
    assert.deepEqual(
      passages([...words, { text: "oops", start, end: 4.9 }]),
      [],
    );
});
test("Childhood rejects fabricated positions or motifs, prevents duplicate stops and strips model text", () => {
  const a = localStops(5);
  assert.deepEqual(
    validStops([{ ...a[2], text: "invented" }, a[0], a[1]], 5),
    a,
  );
  for (const x of [
    null,
    { index: 5, motif: "hills" },
    { index: 2, motif: "__proto__" },
    a[0],
  ])
    assert.equal(validStops([a[0], x, a[2]], 5), null);
  assert.equal(validStops([], 0), null);
  for (let n = 1; n <= 24; n++)
    assert.deepEqual(validStops(localStops(n), n), localStops(n));
});
test("Childhood never pads a short clip and rounds up at halfway", () => {
  assert.deepEqual(routeSteps(1, 351), [176]);
  assert.deepEqual(routeSteps(2, 351), [0, 176]);
  assert.deepEqual(routeSteps(3, 351), [0, 176, 351]);
  assert.deepEqual(routeSteps(0, 351), []);
  assert.deepEqual(routeSteps(1, -1), []);
});
test("all editions have three audio stories and complete route controls", () => {
  const read = (f) => JSON.parse(readFileSync("lib/" + f + ".json", "utf8"));
  const stories = [
    ...Object.values(read("family-stories")),
    ...Object.values(read("family-extras")),
  ];
  const languages = read("childhood-copy");
  assert.equal(Object.keys(languages).length, 11);
  for (const [code, labels] of Object.entries(languages)) {
    assert.deepEqual(Object.keys(labels), Object.keys(languages.en));
    assert.ok(Object.values(labels).every(Boolean));
    const edition = stories.filter((s) => s.code === code);
    assert.equal(edition.length, 3);
    for (const s of edition)
      assert.ok(readFileSync("public" + s.audio).length > 1000);
  }
});
test("each selection slot accepts only its own source passages for all clip lengths", () => {
  for (let n = 1; n <= 24; n++) {
    const lines = Array.from({ length: n }, (_, i) => "voice " + i);
    const plan = selectionPlan(lines);
    const all = Object.values(plan.sections).flat();
    assert.deepEqual(all.map((p) => p.text), lines);
    const answer = {};
    for (const [slot, rows] of Object.entries(plan.sections)) {
      const ids = rows.map((p) => p.id);
      assert.deepEqual(plan.schema.properties[slot].enum, ids);
      answer[slot] = ids.at(-1);
      answer[slot + "Art"] = "hills";
    }
    const stops = readSelection(answer, n);
    assert.equal(stops.length, Math.min(n, 3));
    assert.equal(stops.at(-1).index, n - 1);
    assert.equal(readSelection({ ...answer, first: "p999" }, n), null);
    assert.equal(readSelection({ ...answer, firstArt: "made up" }, n), null);
    if (n > 1)
      assert.equal(readSelection({ ...answer, first: answer.second }, n), null);
  }
  assert.throws(() => selectionPlan([]));
  assert.equal(readSelection({}, 0), null);
});
