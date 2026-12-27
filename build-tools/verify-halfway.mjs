// Run from the Walk with Amma repo root on Node 22 with dependencies installed.
// Usage: node /path/to/verify-halfway.mjs
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const load = (file) => import(pathToFileURL(resolve("lib", file)));
const { available, threshold } = await load("beside.mjs");
const { minimum, maximum } = await load("fitness.mjs");
const { goalSpeech } = await load("voice-goal.mjs");
const editions = Object.keys(
  JSON.parse(readFileSync("lib/voice-goal-copy.json", "utf8")),
);
const point = { count: 175, goal: 350, from: "2026-12-28" };
let n = 0,
  localized = 0;
for (let target = minimum; target <= maximum; target++) {
  const step = threshold(point, target);
  assert.ok(step * 2 >= target && (step - 1) * 2 < target);
  assert.equal(available(point, "2026-12-27", target, target), false);
  assert.equal(available(point, "2026-12-28", step - 1, target), false);
  assert.equal(available(point, "2026-12-28", step, target), true);
  for (const lang of editions) {
    const words = goalSpeech(lang, target);
    const nums = words.match(/[0-9]+/g)?.map(Number);
    assert.deepEqual(nums, [target, step], lang + " goal " + target);
    localized++;
  }
  n++;
}
console.log(
  JSON.stringify(
    {
      minimum,
      maximum,
      receiverGoals: n,
      localizedConfirmationTexts: localized,
      languages: editions.length,
      examples: [50, 101, 351, 1500].map((goal) => ({
        goal,
        opensAt: threshold(point, goal),
      })),
    },
    null,
    2,
  ),
);
