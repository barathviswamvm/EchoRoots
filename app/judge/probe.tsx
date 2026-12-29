"use client";
import { useRef, useState } from "react";
import { threshold, available } from "../../lib/beside.mjs";
import { afterNote } from "../../lib/walking-impact.mjs";
import { guides } from "../../lib/guides";
import { storyFor } from "../../lib/family-stories";
import { ArrowUpRight, AudioLines } from "lucide-react";
import s from "./probe.module.css";

export default function Probe() {
  const [goal, setGoal] = useState(1500),
    [at, setAt] = useState(175),
    [lang, setLang] = useState<keyof typeof guides>("ta");
  const [result, setResult] = useState(""),
    [testing, start] = useState(false);
  const sound = useRef<HTMLAudioElement>(null);
  const mark = { count: at, goal: 350, from: "2026-12-29" },
    n = threshold(mark, goal),
    locked = !available(mark, mark.from, n - 1, goal),
    open = available(mark, mark.from, n, goal);
  const later = afterNote(
    { steps: 990, walkMark: { target: 1500, playedAt: 760 } },
    1500,
    false,
  );
  const sample = storyFor(lang)!;
  const version = useRef(0);
  function measure() {
    const a = sound.current;
    if (!a) return;
    if (testing) {
      version.current++;
      a.pause();
      start(false);
      setResult("");
      return;
    }
    document
      .querySelectorAll("video,audio")
      .forEach((el) => (el as HTMLMediaElement).pause());
    const token = ++version.current;
    start(true);
    setResult("Waiting for playback…");
    a.currentTime = 0;
    const t = performance.now();
    a.onplaying = () => {
      if (token !== version.current) return;
      a.onplaying = null;
      setResult(
        Math.round(performance.now() - t) +
          " ms from tap to first playback event. Cached audio can start faster.",
      );
    };
    a.play().catch(() => {
      if (token === version.current) {
        start(false);
        setResult("Audio could not start. Check connectivity and try again.");
      }
    });
  }
  return (
    <section className={s.panel} id="checks" aria-labelledby="probe-title">
      <small>VERIFICATION / NO SIGN-IN</small>
      <h2 id="probe-title">Check the walk yourself</h2>
      <p>
        These checks use the same step rules as a paired walk. Only the audio
        timing is measured on this device. No walk is saved.
      </p>
      <div className={s.grid}>
        <article>
          <h3>Change the goals</h3>
          <label>
            Amma leaves her note at {at} / 350
            <input
              type="range"
              min="1"
              max="350"
              value={at}
              onChange={(e) => setAt(Number(e.target.value))}
            />
          </label>
          <label>
            Your goal · {goal} steps
            <input
              type="range"
              min="100"
              step="1"
              max="3000"
              value={goal}
              onChange={(e) => setGoal(Number(e.target.value))}
            />
          </label>
          <output>
            {locked && open ? (
              <>
                {n - 1} locked → {n} open
              </>
            ) : (
              "Check failed"
            )}
          </output>
          <p>
            {at} ÷ 350 × {goal}, rounded up to the next whole step. Simulated
            motion.
          </p>
          <details>
            <summary>Separate example · late playback</summary>Unlocked at 750,
            played at 760, stopped at 990. The result is {later} steps after
            playback. That tells us when they walked, not why.
          </details>
        </article>
        <article>
          <h3>Time a voice note</h3>
          <label>
            Fictional voice · Sarvam Bulbul
            <select
              value={lang}
              onChange={(e) => {
                version.current++;
                sound.current?.pause();
                start(false);
                setResult("");
                setLang(e.target.value as keyof typeof guides);
              }}
            >
              {Object.entries(guides).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.native}
                </option>
              ))}
            </select>
          </label>
          <audio
            ref={sound}
            key={lang}
            preload="none"
            src={sample.audio}
            onEnded={() => start(false)}
            onPause={() => start(false)}
          />
          <button onClick={measure}>
            <AudioLines size={20} />
            {testing ? "Stop sample" : "Measure audio start"}
          </button>
          <output>{result || "Ready to test"}</output>
          <p lang={lang}>{sample.words.map((w) => w.text).join(" ")}</p>
          <small>
            Measures file playback in this browser. No synthesis request or
            microphone access.
          </small>
        </article>
        <article>
          <h3>See the evidence</h3>
          <a href="/?lang=en#conversation">
            Translate a Tamil sample live <ArrowUpRight />
          </a>
          <a href="/architecture.svg">
            View the architecture <ArrowUpRight />
          </a>
          <a href="#proof">
            Paired simulation · watch the unlock <ArrowUpRight />
          </a>
          <a href="https://github.com/barathviswamvm/EchoRoots/blob/walk-with-amma/docs/chapter-audit.md">
            33 stories · 66 answer passages <ArrowUpRight />
          </a>
          <a href="#how-it-works">
            Inspect 11 Sarvam integrations <ArrowUpRight />
          </a>
          <a href="/#field">
            Compare consented phone reports <ArrowUpRight />
          </a>
          <p>
            Physical two-phone trials and independent native-speaker review are
            pending. Browser simulations use synthetic movement.
          </p>
        </article>
      </div>
    </section>
  );
}
