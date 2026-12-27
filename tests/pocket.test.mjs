import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { pocketFile } from "../lib/pocket.mjs";
import { mergeSteps, parseSteps } from "../lib/step-file.mjs";

const today = "2026-12-27";
test("Pocket walk proposes a bounded same-day total without automatic addition", () => {
  const initial = { steps: 499, movingMs: 3300, unlocked: [] };
  const file = pocketFile("#pocket=2026-12-27.750", today);
  assert.equal(parseSteps(file, today), 750);
  const merged = mergeSteps(initial, file, today, ["one"]);
  assert.deepEqual(merged, { steps: 750, movingMs: 3300, unlocked: ["one"] });
  assert.deepEqual(mergeSteps(merged, file, today, ["one"]), merged);
  assert.equal(initial.steps, 499);
});
test("Pocket walk discards old, partial, duplicated or tampered links", () => {
  for (const text of [
    "",
    "#pocket",
    "#pocket=2026-12-26.750",
    ...[
      "0",
      "-16",
      "03",
      "100001",
      "9007199254740992",
      "1.2",
      "1#insights",
      "1&share=yes",
      "1\n",
      "1%20",
    ].map((tail) => "#pocket=" + today + "." + tail),
  ])
    assert.throws(() => pocketFile(text, today));
});
test("All eleven pocket walk locales have matching Android and review labels", () => {
  const read = (path) =>
    readFileSync(new URL("../" + path, import.meta.url), "utf8");
  const android = (suffix) =>
    Object.fromEntries(
      [
        ...read(
          "android/app/src/main/res/values" + suffix + "/strings.xml",
        ).matchAll(/<string name="(\w+)">(.+?)<\/string>/g),
      ].map(([, k, v]) => [k, v]),
    );
  const english = android("");
  const editions = JSON.parse(read("lib/family-stories.json"));
  assert.equal(Object.keys(editions).length, 10);
  for (const [code, { brand }] of Object.entries(editions)) {
    const labels = android("-" + code);
    const web = JSON.parse(read("lib/ui/" + code + ".json"));
    assert.deepEqual(Object.keys(labels).sort(), Object.keys(english).sort());
    assert.equal(labels.app_name, brand);
    assert.equal(labels.pocket, web[english.pocket]);
    assert.notEqual(labels.stop, english.stop);
  }
  const manifest = read("android/app/src/main/AndroidManifest.xml");
  assert.doesNotMatch(
    manifest,
    /permission\.(INTERNET|RECORD_AUDIO|ACCESS_FINE_LOCATION)/,
  );
  assert.match(manifest, /android:foregroundServiceType="health"/);
});
