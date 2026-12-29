import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { exampleWeek, weekReport } from "../lib/family-week.mjs";
import { weekStory, excerpt } from "../lib/week-story.mjs";

test("Film totals match the challenge, excluding rest and unobserved days", () => {
  const { report } = exampleWeek("2026-12-29");
  const data = weekStory(report, {}, true);
  assert.deepEqual(data.points, [1625, 1770, null, 1500, 1725, null, 1600]);
  assert.equal(data.total, 8220);
  assert.equal(data.peak, 1);
  assert.equal(data.shared, 4);
  assert.equal(data.mine, 5);
  assert.equal(data.after, 2475);
  assert.equal(data.sample, true);
});
test("Solo, late join and days yet to come cannot imply a family result", () => {
  const view = weekReport(
    { start: "2026-12-26", joined: 1, goal: 450, rests: 0 },
    {
      "2026-12-26": { steps: 2000 },
      "2026-12-27": { steps: 450 },
      "2026-12-28": { steps: 600 },
      "2026-12-30": { steps: 1200 },
    },
    "2026-12-28",
  );
  const data = weekStory(view, {}, false);
  assert.equal(data.shared, null);
  assert.equal(data.after, null);
  assert.equal(data.total, 450);
  assert.equal(data.sample, false);
  assert.equal(data.peak, 1);
});
test("Film excerpts exclude untimed and private fields and stop after ten seconds", () => {
  assert.deepEqual(excerpt(null), []);
  assert.deepEqual(
    excerpt({
      words: [
        { start: 0, end: 5, text: "here", speaker: "Private" },
        { start: 9, end: 10.2, text: "private" },
        { text: "untimed" },
      ],
    }),
    [{ start: 0, end: 5, text: "here" }],
  );
});
test("Every language has seven different prompts plus a local film experience", () => {
  const copy = JSON.parse(
    readFileSync(new URL("../lib/week-film.json", import.meta.url)),
  );
  assert.deepEqual(
    Object.keys(copy).sort(),
    "bn en gu hi kn ml mr or pa ta te".split(" "),
  );
  for (const [lang, t] of Object.entries(copy)) {
    assert.equal(t.length, 11);
    assert.equal(new Set(t.slice(2, 9)).size, 7);
    assert(t.every((v, i) => v.trim() && (lang === "en" || v !== copy.en[i])));
  }
});
