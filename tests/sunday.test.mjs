import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  packet,
  brief,
  readLetter,
  options,
  keepsake,
} from "../lib/sunday.mjs";
const load = (name) =>
  JSON.parse(
    readFileSync(new URL("../lib/sample-" + name + ".json", import.meta.url)),
  );
const week = load("week"),
  result = load("letter"),
  raw = JSON.stringify(result);
test("Cowork sample round trip keeps counts local and drops excerpts", () => {
  const saved = readLetter(raw, week);
  assert.deepEqual(saved, {
    ...result,
    language: "English",
    steps: 3400,
    flowers: 5,
  });
  assert.deepEqual(readLetter("```json\n" + raw + "\n```", week), saved);
  assert.throws(() => keepsake.parse({ ...saved, excerpts: week.excerpts }));
});
test("Sunday export drops unrelated story properties, supports eleven languages", () => {
  const input = {
    ...week,
    diary: "hidden",
    speaker: "hidden",
    clip: "hidden",
    location: "hidden",
    unlocked: ["hidden"],
  };
  assert.deepEqual(packet(input), week);
  assert.ok(!brief(input).includes("hidden"));
  assert.equal(options.length, 11);
  for (const [, language] of options)
    assert.equal(
      packet({ ...week, language, excerpts: [] }).language,
      language,
    );
});
test("reject excess memories, invalid dates, unsupported languages and impossible counts", () => {
  for (const diff of [
    { excerpts: ["x", "y", "z"] },
    { excerpts: ["x".repeat(241)] },
    { steps: -1 },
    { steps: 1.5 },
    { flowers: 8 },
    { language: "unknown" },
    { week: "2026-02-30" },
  ])
    assert.throws(() => packet({ ...week, ...diff }));
});
test("reject mismatched or malformed imports and untrusted extra fields", () => {
  for (const diff of [
    { week: "2026-12-21" },
    { format: "other" },
    { steps: 42 },
    { notice: "<script>" },
    { question: "www.example.org" },
    { letter: "https://example.org" },
    { letter: " " },
    { letter: "a".repeat(701) },
    { notice: null },
    { notice: "a".repeat(141) },
    { question: "a".repeat(151) },
  ])
    assert.throws(() =>
      readLetter(JSON.stringify({ ...result, ...diff }), week),
    );
  for (const text of ["", raw + raw, "a".repeat(8300), null])
    assert.throws(() => readLetter(text, week));
});
test("Tamil and other native scripts survive import", () => {
  const tamil = "மல்லிகை மணம் நினைவில் இருக்கிறதா?";
  assert.equal(
    readLetter(JSON.stringify({ ...result, question: tamil }), {
      ...week,
      language: "Tamil",
    }).question,
    tamil,
  );
});
