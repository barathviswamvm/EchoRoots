import assert from "node:assert/strict";
import { test } from "node:test";
import {
  checkStoryboard,
  illustratedRoute,
  journeyChoices,
  journeyProgress,
  textForJourney,
} from "../lib/journey.mjs";

test("the 500-step unlock is earned, with three distinct intermediate scenes", () => {
  const values = [0, 99, 100, 249, 250, 399, 400, 499, 500, 600];
  assert.deepEqual(
    values.map((n) => journeyProgress(n).index),
    [0, 0, 1, 1, 2, 2, 3, 3, 4, 4],
  );
  assert.equal(journeyProgress(499.99).complete, false);
  assert.equal(journeyProgress(500).complete, true);
  assert.equal(journeyProgress(300).remaining, 100);
  assert.equal(journeyProgress(Infinity).steps, 0);
  assert.equal(journeyProgress(-1).steps, 0);
});

test("local scene order reflects the actual story, even without translation", () => {
  const route = (m) => illustratedRoute(m).map((x) => x.motif);
  assert.deepEqual(
    route({
      translated: "Walked to a riverbank every day. We picked jasmine.",
    }),
    ["temple", "river", "jasmine"],
  );
  assert.deepEqual(
    route({
      transcript: "One day it started raining. We shared tea under the banyan.",
    }),
    ["rain", "tea", "banyan"],
  );
  assert.deepEqual(route({ transcript: "ஆற்றங்கரை மல்லிப்பூ மாலை" }), [
    "river",
    "jasmine",
    "garland",
  ]);
  assert(!route({transcript:"The train to school"}).includes("rain"));
  for (const transcript of ["Bicycle ride","A quiet memory","The road to school","Three bricks for wickets"]){
    assert(!route({transcript}).includes("jasmine"));
  }
  const sparse = route({ translated: "A memory" });
  assert.equal(new Set(sparse).size, 3);
  assert.deepEqual(route({ translated: "A memory" }), sparse);
});

test("preview restricts audio to the fictional examples and never sends diary text", () => {
  const sample = { id: "amma0" },
    privateNote = {
      id: "amma0-different",
      clip: { size: 12 },
      diary: "my secret",
      transcript: "A spoken line",
      locale: "en-IN",
      translated: "a translation",
    };
  const stories = [sample, privateNote, { id: "other" }];
  assert.deepEqual(journeyChoices(stories, true), [sample]);
  assert.deepEqual(journeyChoices(stories, false), [sample, privateNote]);
  assert.equal(textForJourney(privateNote), "A spoken line");
  assert.equal(textForJourney({ diary: "secret" }), "");
});

test("generated prompts must use distinct known motifs and bounded plain text", () => {
  const ok = illustratedRoute({ title: "Tea on the river" });
  assert.equal(checkStoryboard(ok), true);
  for (const bad of [
    null,
    {},
    [],
    [null, null, null],
    [ok[0], ok[0], ok[2]],
    ok.slice(0, 2),
  ])
    assert.equal(checkStoryboard(bad), false);
  for (const patch of [
    { motif: "constructor" },
    { motif: "other" },
    { cue: "a".repeat(113) },
    { cue: "<u>" },
    { cue: " " },
  ])
    assert.equal(
      checkStoryboard([{ ...ok[0], ...patch }, ok[1], ok[2]]),
      false,
    );
});

import { curateScenes } from "../lib/journey.mjs";
test("Storyboard repairs repeated stops and drops invented narration", () => {
  const a = curateScenes(
    [
      { motif: "river", cue: "We went every day." },
      { motif: "river", cue: "I loved it." },
      { motif: "tea", cue: "What scent do you remember?" },
    ],
    "Tea by the river",
  );
  assert.equal(checkStoryboard(a), true);
  assert(!JSON.stringify(a).includes("every day"));
  assert.equal(a[2].cue, "What scent do you remember?");
  assert.equal(curateScenes([{ motif: "bogus" }, null, null], ""), null);
});
