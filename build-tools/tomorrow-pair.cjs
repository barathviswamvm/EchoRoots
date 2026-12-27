// Run against a local production build with LOCAL_PAIR_TEST=1. Uses fictional audio and simulated device motion.
const steps = async (p, n) =>
  p.evaluate((n) => {
    let t = window.ts || 1;
    for (let i = 0; i < n * 10; i++) {
      const e = new Event("devicemotion");
      Object.defineProperties(e, {
        accelerationIncludingGravity: {
          value: { x: 0, y: 0, z: 9.8 + Math.sin((Math.PI * i) / 5) * 2 },
        },
        timeStamp: { value: t },
      });
      window.dispatchEvent(e);
      t += 52;
    }
    window.ts = t;
  }, n);
const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
const port = Number(process.env.PORT || 3000);
assert(Number.isInteger(port) && port > 0 && port < 65536);
const base = "http://localhost:" + port;
const copy = require("../lib/tomorrow-copy.json");
const hi = require("../lib/ui/hi.json");
const button = (p, n) => p.getByRole("button", { name: n, exact: true });
const errors = [],
  calls = [];
(async () => {
  const b = await chromium.launch({
    channel: "chrome",
    args: [
      "--disable-background-networking",
      "--use-fake-device-for-media-stream",
      "--use-fake-ui-for-media-stream",
      "--use-file-for-fake-audio-capture=" +
        require("path").resolve(__dirname, "../public/family/hi.wav"),
    ],
  });
  const page = () =>
    b.newPage({ viewport: { width: 390, height: 800 }, deviceScaleFactor: 3 });
  const a = await page(),
    h = await page();
  const join = async (p, n) => {
    await p.locator(".pairing input[placeholder]").fill(n);
    await p.locator(".pairing .consent input").check();
    await p.locator(".pairing button.ink").click();
  };
  const sync = async (p) => {
    await button(p, p === a ? "Sync now" : hi["Sync now"]).click();
    await p.waitForTimeout(360);
  };
  try {
    for (const p of [a, h]) {
      p.setDefaultTimeout(17500);
      // No third-party requests or live speech endpoints are needed.
      await p.route("**/*", (r) => {
        const u = new URL(r.request().url());
        if (
          u.origin !== base ||
          (u.pathname.startsWith("/api/") &&
            !["/api/pair", "/api/group"].includes(u.pathname))
        )
          return r.abort();
        return r.continue();
      });
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("request", (r) => {
        if (!r.url().includes("/api/") || r.method() !== "POST") return;
        const tx = r.postDataJSON();
        calls.push(tx);
      });
      await p.addInitScript(
        (goal) => {
          if (!localStorage.getItem("amma:pace:v1"))
            localStorage.setItem(
              "amma:pace:v1",
              JSON.stringify({ goal, rest: "" }),
            );
          localStorage.setItem("amma:welcomed", "1");
        },
        p === a ? 100 : 200,
      );
    }
    await a.goto(base + "/?lang=en#beside", { waitUntil: "domcontentloaded" });
    await a.locator(".ttDuo .pairCard").first().click();
    await join(a, "Anu");
    await a.locator(".pairing input[readonly]").waitFor({ state: "attached" });
    const url = new URL(
      await a.locator(".pairing input[readonly]").inputValue(),
    );
    assert.equal(url.origin, base);
    url.searchParams.set("lang", "hi");
    await h.goto(url.toString(), { waitUntil: "domcontentloaded" });
    await join(h, "Maa");
    await h.locator(".pairCode").waitFor();
    await sync(a);
    assert.equal(
      await a.locator(".pairCode").innerText(),
      await h.locator(".pairCode").innerText(),
    );
    await button(a, "Codes match · Connect").click();
    console.log("PAIR approval");
    for (const p of [h, a, h]) await sync(p);
    for (const p of [h, a]) {
      await p.locator(".pairing button.round").click();
      await p.goto(base + "/?lang=" + (p === a ? "en" : "hi") + "#beside", {
        waitUntil: "domcontentloaded",
      });
      await p.locator(".fwGuided").waitFor();
    }
    console.log("PAIR UI completed");
    await a.locator("[data-tomorrow-toggle]").click();
    await a.locator("[data-question=dream]").click();
    await a.locator("[data-tomorrow-send]").click();
    await a.getByText(copy.en.sent).waitFor();
    await h.locator(".pairCard").first().click();
    await sync(h);
    await h.locator(".pairing button.round").click();
    await h.locator("[data-tomorrow] blockquote").first().waitFor();
    assert.equal(
      await h.locator("[data-tomorrow] blockquote").first().innerText(),
      copy.hi.dream,
    );
    console.log("PASS localized English prompt received in Hindi");
    const reply = h.locator("[data-tomorrow-reply]");
    await reply.locator("button").first().click();
    await button(h, hi["Stop recording"]).waitFor();
    await h.waitForTimeout(1600);
    await button(h, hi["Stop recording"]).click();
    await reply.locator("audio").waitFor();
    const draft = await reply.locator("audio").getAttribute("src");
    assert(
      draft.startsWith("data:audio/wav;base64,UklGR") && draft.length > 13000,
    );
    await reply.locator(".ttRow button.ttMain").click();
    await h.getByText(copy.hi.ready, { exact: true }).first().waitFor();
    await a.locator(".bmPin").waitFor({ timeout: 10500 });
    console.log("REPLY", await a.locator(".bmPin").innerText());
    assert(await a.locator(".bmPin").isDisabled());
    assert((await a.locator(".bmPin").innerText()).includes(copy.en.title));
    // The server envelope must not include a raw question, display name or WAV.
    const envelope = calls.find((t) => t.op === "mark");
    assert(
      envelope &&
        envelope.profile &&
        envelope.voice &&
        !envelope.voice.startsWith("UklGR"),
    );
    assert(
      !calls.some(
        (t) =>
          JSON.stringify(t).includes("dream") ||
          JSON.stringify(t).includes("UklGR") ||
          JSON.stringify(t).includes("Anu"),
      ),
    );
    console.log("PASS encrypted profile, marker and WAV");
    const startWalk = async (p) => {
      await button(p, "Walk together").click();
      await button(p, "Pause walk").first().waitFor();
    };
    await startWalk(a);
    await steps(a, 55);
    await a.waitForTimeout(430);
    assert(await a.locator(".bmPin").isDisabled());
    assert(!calls.some((r) => r.op === "hear"));
    console.log(
      "PASS still locked after 55/100 today",
      await a.locator(".ttPair").innerText(),
    );
    await button(a, "Pause walk").last().click();
    await a.clock.setFixedTime(new Date(Date.now() + 86400000));
    await a.reload({ waitUntil: "domcontentloaded" });
    await a.locator(".bmPin").waitFor({ timeout: 10000 });
    await a.evaluate(() =>
      window.addEventListener("beside:heard", () => (window.heard = true)),
    );
    await a.evaluate(() => {
      location.hash = "field";
    });
    await a.locator(".fieldCheck[open] .fieldStart").click();
    await a.locator(".bmInbox input").check();
    assert(await a.locator(".bmInbox input").isChecked());
    await startWalk(a);
    await steps(a, 49);
    await a.waitForTimeout(400);
    assert(await a.locator(".bmPin").isDisabled());
    assert(!calls.some((t) => t.op === "hear"));
    console.log(
      "PASS simulated next day 49/100 locked",
      await a.locator(".ttPair").innerText(),
    );
    await steps(a, 1);
    await a.waitForFunction(() => window.heard);
    assert.equal(
      await a.locator(".bmInbox audio").evaluate((x) => x.src),
      draft,
    );
    console.log(
      "PASS simulated next day 50/100 autoplay received exact equal audio",
    );
    const observed = await a.evaluate(() => ({
      field: JSON.parse(localStorage.getItem("amma:field:v1")),
      days: Object.values(JSON.parse(localStorage.getItem("amma:steps:v1"))),
    }));
    assert.equal(observed.field.playbackStep, 50);
    assert.equal(observed.field.unlockedAt, 50);
    assert.equal(observed.days.at(-1).walkMark.playedAt, 50);
    assert.equal(observed.days.at(-2).walkMark.playedAt, null);
    console.log(
      "PASS first actual playback stored at step 50, locked day unaffected",
    );
    assert.deepEqual(errors, []);
    console.log(
      "PASS real browser two-profile tomorrow roundtrip with simulated motion and audio.",
    );
  } finally {
    try {
      await a.locator(".pairCard").first().click({ timeout: 1500 });
      await button(a, "Disconnect").click({ timeout: 1000 });
      await button(a, "End for both devices").click({ timeout: 1000 });
    } catch {}
    await b.close();
  }
})();
