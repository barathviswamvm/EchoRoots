import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { localizer } from "../lib/localizer.mjs";
const file = (path) =>
  readFileSync(new URL("../" + path, import.meta.url), "utf8");
const json = (path) => JSON.parse(file("lib/" + path + ".json"));
const editions = json("meet-halfway");
const samples = Object.values({
  ...json("family-stories"),
  ...json("family-extras"),
});

test("every family preview has its own playable sample, captions and native labels", () => {
  assert.equal(Object.keys(editions).length, 11);
  for (const [language, actions] of Object.entries(editions)) {
    const sample = samples.find((s) => s.id === "home-" + language);
    assert.ok(sample, language);
    assert.equal(actions.length, 4);
    for (const phrase of actions)
      assert.match(
        phrase,
        language === "en" ? /[a-z]/i : /[\u0900-\u0d7f]/u,
        language,
      );
    if (language !== "en") {
      const copy = localizer(json("ui/" + language));
      for (const phrase of [
        "Record a reply",
        "Pause",
        "Play",
        "Replay",
        "Simulated steps · Nothing saved",
        "You",
        "Amma mode",
      ])
        assert.match(copy(phrase), /[\u0900-\u0d7f]/u, language + " " + phrase);
    }
    assert.ok(sample.words.length > 0, language);
    for (const word of sample.words) {
      assert.ok(
        word.text.trim() &&
          word.start >= 0 &&
          word.end > word.start &&
          word.end <= sample.seconds + 0.12,
        language + " " + word.text,
      );
    }
    assert.equal(file("public" + sample.audio).slice(0, 4), "RIFF");
  }
});

test("practice voice replies remain temporary, local and short", () => {
  const source = file("app/practice-reply.tsx");
  assert.doesNotMatch(
    source,
    /\b(?:fetch|XMLHttpRequest|localStorage|indexedDB|sessionStorage|sendBeacon)\b/,
  );
  assert.match(source, /setTimeout\(stop, 5000\)/);
  assert.match(source, /URL.revokeObjectURL/);
  assert.match(source, /stream\.getTracks\(\)/);
  assert.match(source, /visibilitychange/);
});
