import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { inspectSample } from "../lib/letter-proof.mjs";
import { brief, readLetter } from "../lib/sunday.mjs";

const asset = (path) => readFileSync(new URL("../" + path, import.meta.url));
const week = JSON.parse(asset("lib/sample-week.json"));
const reply = JSON.parse(asset("lib/sample-letter.json"));
test("the downloadable Cowork example replays through the real exporter and importer", () => {
  const run = JSON.parse(JSON.stringify(inspectSample(week, reply)));
  assert.deepEqual(run.input, week);
  assert.deepEqual(run.reply, reply);
  assert.equal(run.request, brief(week));
  assert.deepEqual(readLetter(JSON.stringify(run.reply), run.input), {
    ...reply,
    ...run.localTotals,
  });
  assert.deepEqual(run.challenge, {
    newSteps: 500,
    whileWalking: reply.notice,
    reflection: reply.question,
  });
  assert.match(run.skillSource, /\/cowork\/amma-sunday-letter\/SKILL.md$/);
  assert.ok(
    asset("public/" + run.skill + ".zip").includes(
      Buffer.from(run.skill + "/SKILL.md"),
    ),
  );
  assert.ok(
    asset("cowork/" + run.skill + "/SKILL.md").includes(
      Buffer.from("name: " + run.skill),
    ),
  );
});
test("the example drops additional input data and rejects changed dates and new totals", () => {
  const run = inspectSample(
    { ...week, voice: "private audio", draft: "private notes" },
    reply,
  );
  assert.ok(!JSON.stringify(run).includes("private"));
  assert.throws(() => inspectSample(week, { ...reply, week: "2026-12-13" }));
  assert.throws(() => inspectSample(week, { ...reply, steps: 2000 }));
});
