import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { showFirstWalk } from "../lib/welcome.mjs";
import { localizer } from "../lib/localizer.mjs";

test("fresh walkers see onboarding but invitations, demos and returning walkers go directly to their destination", () => {
  const empty = () => null;
  assert.equal(showFirstWalk("", empty), true);
  for (const item of [
    "amma:welcomed",
    "amma:steps:v1",
    "amma:pair:v1",
    "amma:pace:v1",
    "amma:marathon:v1",
  ]) {
    const stored = (name) => (name === item ? "1" : null);
    assert.equal(showFirstWalk("", stored), false, item);
    assert.equal(showFirstWalk("#welcome", stored), true, item);
  }
  const inaccessible = () => {
    throw Error("Unavailable");
  };
  assert.equal(showFirstWalk("", inaccessible), true);
  for (const hash of [
    "#walk",
    "#minute",
    "#beside",
    "#stories",
    "#workout",
    "#pair=test",
    "#circle=test",
  ]) {
    assert.equal(showFirstWalk(hash, empty), false, hash);
    assert.equal(showFirstWalk(hash, inaccessible), false, hash);
  }
});

test("native onboarding has a local scene, a complete story and all entry actions in each supported Indian language", () => {
  const editions = {
    hi: "Neighbourhood garden",
    ta: "Coastal path",
    te: "Lakeside path",
    kn: "Coffee trail",
    ml: "Backwaters",
    mr: "Monsoon hills",
    bn: "Riverbank",
    gu: "Kite skies",
    pa: "Mustard fields",
    or: "Lagoon shore",
  };
  const places = new Set();
  for (const [lang, place] of Object.entries(editions)) {
    const labels = JSON.parse(
      readFileSync(new URL("../lib/ui/" + lang + ".json", import.meta.url)),
    );
    const copy = localizer(labels);
    for (const key of [
      place,
      "Amma walks at sunrise.",
      "I walk at dusk.",
      "We still walk together.",
      "Take your own route. Hear a voice from home as you reach the same point in your walks.",
      "Walk with my family",
      "Walk on my own",
      "Try a walk in 60 seconds",
      "Go to Today",
      "Choose a walk",
      "Watch the film",
    ]) {
      assert.match(copy(key), /[\u0900-\u0d7f]/u, lang + " " + key);
      assert.doesNotMatch(copy(key), /[a-z]/i, lang + " " + key);
    }
    assert.match(copy("Try a walk in 60 seconds"), /60/);
    places.add(copy(place));
  }
  assert.equal(places.size, 10);
});
