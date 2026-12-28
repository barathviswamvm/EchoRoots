import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { sections, screenFor, sectionOf } from "../lib/sections.mjs";

test("each secondary destination has one main section and its own direct link", () => {
  const screens = Object.values(sections).flat();
  assert.equal(new Set(screens).size, screens.length);
  for (const [section, views] of Object.entries(sections)) {
    assert.equal(section, views[0]);
    assert(views.length <= 4);
    for (const view of views) {
      assert.equal(sectionOf(view), section);
      assert.equal(screenFor("#" + view), view);
    }
  }
});

test("existing invite, step, and story links resolve without turning payloads into menu links", () => {
  for (const [hash, view, parent] of [
    ["#beside", "together", "together"],
    ["#tomorrow", "together", "together"],
    ["#circle=private", "generations", "together"],
    ["#pocket=2026-12-28.750", "pocket", "insights"],
    ["#impact", "impact", "insights"],
    ["#childhood", "childhood", "journal"],
    ["#future", "future", "walk"],
    ["#conversation", "conversation", "journal"],
    ["#amma", "amma", "amma"],
    ["#garden", "garden", "garden"],
    ["#routine", "walk", "walk"],
    ["#unknown", "walk", "walk"],
  ]) {
    assert.equal(screenFor(hash), view);
    assert.equal(sectionOf(view), parent);
  }
});

test("every secondary link has a distinct translated label in all ten Indian languages", () => {
  const keys = [
    "Pair",
    "Group",
    "Files",
    "Stories",
    "Ask",
    "Translate",
    "Studio",
    "Week",
    "Goals",
    "Compare",
    "Import",
  ];
  for (const code of [
    "ta",
    "hi",
    "bn",
    "te",
    "or",
    "mr",
    "gu",
    "pa",
    "kn",
    "ml",
  ]) {
    const labels = JSON.parse(
      readFileSync(new URL("../lib/ui/" + code + ".json", import.meta.url)),
    );
    for (const key of keys) {
      assert(labels[key]?.trim() && labels[key] !== key, code + " " + key);
    }
    assert.equal(new Set(keys.map((k) => labels[k])).size, keys.length);
  }
});
