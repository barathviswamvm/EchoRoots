import { test } from "node:test";
import assert from "node:assert/strict";
import { mergeSteps, parseSteps } from "../lib/step-file.mjs";
import { profile } from "../lib/pair-client.mjs";
const day = "2026-12-25",
  file = (n) => JSON.stringify({ format: "amma-steps-1", date: day, steps: n });
test("Import applies today's higher total once, preserving voice order and measured time", () => {
  const before = {
    steps: 510,
    movingMs: 217000,
    intervals: 490,
    unlocked: ["one"],
  };
  const after = mergeSteps(before, file(1500), day, ["one", "two", "three"]);
  assert.deepEqual(after, {
    ...before,
    steps: 1500,
    unlocked: ["one", "two", "three"],
  });
  assert.deepEqual(mergeSteps(after, file(1500), day, []), after);
  assert.deepEqual(mergeSteps(after, file(1499), day, []), after);
});
test("Step file rejects stale, oversized, fractional or unrelated data", () => {
  for (const raw of [
    file(-1),
    file(0),
    file(1.5),
    file(100001),
    file("500"),
    file(500).replace("25", "26"),
    '{"days":[]}',
    file(300) + " ".repeat(300),
  ])
    assert.throws(() => parseSteps(raw, day));
});
test("Paired questions require an ID and bounded text, and exclude private diary fields", () => {
  const d = { name: "Anu", goal: 1500, days: [[day, 700]] },
    question = { id: "a".repeat(48), text: "Where did you walk?" };
  assert.deepEqual(profile.parse({ ...d, question }).question, question);
  for (const v of [
    { ...question, text: "" },
    { ...question, text: "x".repeat(241) },
    { ...question, diary: "no" },
    { text: "hello" },
  ])
    assert.equal(profile.safeParse({ ...d, question: v }).success, false);
});
