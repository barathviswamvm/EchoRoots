import { test } from "node:test";
import assert from "node:assert/strict";
import { spec, checkCard, createWalk } from "../lib/walking-agent.mjs";
import { isDemoStory } from "../lib/journey.mjs";
import { advance } from "../lib/walk.mjs";
import { minuteAudio } from "../lib/minute.mjs";
import first from "../lib/family-stories.json" with { type: "json" };
import extra from "../lib/family-extras.json" with { type: "json" };
import { readFileSync } from "node:fs";
test("Cowork has no enabled built-in tools and requires a three-field result", () => {
  assert(Object.values(spec.settings.builtin_tools).every((v) => v === false));
  assert.deepEqual(spec.settings.output_schema.required, [
    "title",
    "notice",
    "question",
  ]);
  const card = {
    title: "On the way",
    notice: "Listen to a bell.",
    question: "What do you remember?",
  };
  assert.deepEqual(checkCard(JSON.stringify(card), "en"), card);
  for (const bad of [
    { ...card, steps: 500 },
    { ...card, notice: "See https://example.com" },
    { ...card, question: "Go 3000 steps" },
    { notice: "Look" },
    null,
  ]) {
    assert.throws(() => checkCard(JSON.stringify(bad), "en"));
  }
  assert.throws(() => checkCard(JSON.stringify(card), "hi"));
});
test("mixed-language and repeated scenes are rejected before opening a conversation", async () => {
  await assert.rejects(createWalk(first.hi, first.ta, "Tamil"));
  await assert.rejects(createWalk(first.hi, first.hi, "Hindi"));
});
test("each locale awards three distinct stories, with playable answer ranges and recorded questions", () => {
  const library = [...Object.values(first), ...Object.values(extra)];
  assert.equal(library.length, 33);
  assert.equal(new Set(library.map((v) => v.title)).size, 33);
  for (const lang of ["en", ...Object.keys(first)]) {
    const prefix = "home-" + lang;
    const ids = [prefix, prefix + "-2", prefix + "-3"];
    assert.deepEqual(
      advance({ steps: 0, unlocked: [] }, 1500, ids).unlocked,
      ids,
    );
    for (const id of ids) {
      const item = library.find((v) => v.id === id);
      assert.equal(item.code, lang);
      assert(isDemoStory(item));
      const cues = minuteAudio(item.words, 2, item);
      for (const [key, time] of [
        ["audio", item.seconds],
        ["ask1", item.ask1Seconds],
        ["ask2", item.ask2Seconds],
      ]) {
        const file = readFileSync("public" + item[key]);
        assert.equal(file.toString("ascii", 0, 4), "RIFF");
        assert(Math.abs(time - (file.length - 44) / 32000) < 0.005, id);
      }
      assert(cues[2].at + cues[2].duration < 31.4, id);
      assert(cues[4].at + cues[4].duration < 39, id);
      assert(cues[2].duration > 0 && cues[4].duration > 0, id);
      assert(cues[2].offset + cues[2].duration < cues[4].offset, id);
      assert(cues[4].offset + cues[4].duration <= item.seconds + 0.001, id);
    }
  }
});
