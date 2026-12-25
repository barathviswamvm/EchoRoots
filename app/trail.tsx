"use client";
import { useEffect, useState, useRef } from "react";
import {
  Footprints,
  Play,
  Pause,
  Sun,
  Check,
  LockKeyhole,
  ArrowRight,
  Flower2,
  HeartHandshake,
  AudioLines,
  ChevronRight,
  TreeDeciduous,
  Waves,
  Mic,
  Headphones,
  MessagesSquare,
} from "lucide-react";
import type { Memory } from "../lib/archive";
import { interval, goal, streak, recentWeek, route } from "../lib/walk.mjs";
import type useWalk from "./use-walk";
import chapters from "../lib/amma.json";
import { eligible } from "../lib/evidence.mjs";
import { guides } from "../lib/guides";
import { Languages } from "lucide-react";
import { useSpoken } from "./spoken";
import Companion from "./companion";
import { ready } from "./relay";
const info = [
  [
    "The river path",
    "When I was little, I walked to the riverbank with Grandma every day. We picked jasmine on the way.",
    "Where did you walk with Grandma?",
  ],
  [
    "Jasmine in my hair",
    "Grandma made the jasmine into a garland. Only on my birthday would she put it in my hair.",
    "What did Grandma make with the flowers?",
  ],
  [
    "Tea in the rain",
    "One day it started raining. The two of us stood under a big banyan tree and drank hot tea.",
    "Where did you shelter from the rain?",
  ],
];
export const samples: Memory[] = chapters.map((part, i) => ({
  ...part,
  id: "amma" + i,
  created: 0,
  locale: "ta-IN",
  speaker: "Amma",
  title: info[i][0],
  translated: info[i][1],
  question: info[i][2],
}));
export const questions = [
  "Where did she walk as a child?",
  "What did she do with the jasmine?",
  "What did they drink?",
];
const num = (x: number) => x.toLocaleString("en-IN");
type Walk = ReturnType<typeof useWalk>;
export function useSamples() {
  const [clips, set] = useState(samples);
  useEffect(() => {
    let closed = false;
    void Promise.all(
      samples.map(async (m) => {
        const res = await fetch("/" + m.id + ".wav");
        if (!res.ok) throw Error();
        return { ...m, clip: await res.blob() };
      }),
    )
      .then((arr) => {
        if (!closed) set(arr);
      })
      .catch(() => {});
    return () => {
      closed = true;
    };
  }, []);
  return clips;
}
export default function Trail({
  walk: w,
  voice,
  live,
  covered,
  library,
  ids,
  ask,
  relay,
  begin,
}: {
  walk: Walk;
  voice: boolean;
  live: boolean;
  covered: boolean;
  library: Memory[];
  ids: string[];
  ask: (m: Memory) => void;
  relay: () => void;
  begin: (lang: string, prompt: string) => void;
}) {
  const [language, setLanguage] = useState("en");
  useEffect(() => {
    try {
      const locale = localStorage.getItem("amma:guide");
      if (locale && Object.hasOwn(guides, locale)) setLanguage(locale);
    } catch {}
  }, []);
  const { controls, enabled, speak, stop } = useSpoken(language, covered);
  const guide = guides[language],
    prompts = guide.prompts;
  const [pick, select] = useState<number | null>(null);
  const { day, today, days, demo } = w;
  const { steps, unlocked } = day;
  const path = route(demo ? [] : ids, unlocked);
  const latest = Math.max(0, unlocked.length - 1);
  const start = Math.max(0, Math.floor(latest / 3) * 3);
  const current = pick !== null && pick < unlocked.length ? pick : latest;
  const chosen = library.find((m) => m.id === unlocked[current]);
  const week = today ? recentWeek(today) : [],
    run = today ? streak(days, today) : 0;
  const date = today ? new Date(today + "T12:00:00") : null;
  const incoming =
    library.find((m) => !ready(m, w.total)) ||
    library.find((m) => m.relayStart !== undefined);
  const [autoplay, setAutoplay] = useState(false);
  const previous = useRef({ demo, latest: unlocked.length });
  const playNow = useRef(false);
  const player = useRef<HTMLAudioElement>(null);
  const storyBox = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const changed =
      previous.current.latest !== unlocked.length ||
      previous.current.demo !== demo;
    const milestone = changed && unlocked.length > 0 && (demo || w.active);
    const unlock = milestone && (demo || autoplay);
    previous.current = { latest: unlocked.length, demo };
    if (changed) stop();
    const a = player.current;
    if (
      !chosen ||
      !a ||
      document.hidden ||
      document.querySelector("dialog[open]")
    )
      return;
    const shouldPlay = unlock || playNow.current;
    playNow.current = false;
    if (demo && shouldPlay)
      storyBox.current?.scrollIntoView({ block: "nearest" });
    const play = () => {
      if (shouldPlay)
        requestAnimationFrame(() => {
          if (
            player.current === a &&
            !document.hidden &&
            !document.querySelector("dialog[open]")
          )
            void a.play().catch(() => {});
        });
    };
    if (milestone && enabled) {
      void speak(
        unlocked.length === 3
          ? "goal"
          : unlocked.length > 3
            ? "again"
            : String(unlocked.length * interval),
      ).then((ok) => {
        if (ok) play();
      });
    } else play();
  }, [
    demo,
    chosen,
    unlocked.length,
    autoplay,
    w.active,
    current,
    enabled,
    speak,
    stop,
  ]);
  useEffect(() => {
    const onHide = () => {
      if (document.hidden) player.current?.pause();
    };
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, []);
  const done = steps >= goal;
  const gap = interval - (steps % interval);
  const activeDays = Object.values(days).filter(
    (d) => d.steps >= interval,
  ).length;
  const prompt =
    prompts[
      Math.max(0, activeDays - (days[today]?.steps >= interval ? 1 : 0)) % 7
    ];
  useEffect(() => select(null), [unlocked.length, today, demo]);
  return (
    <>
      <section className="land">
        <label className="guidePicker">
          <Languages size={17} />
          <span lang={language}>{guide.native}</span>
          <span aria-hidden>⌄</span>
          <select
            aria-label="Walking guide and story captions"
            value={language}
            onChange={(e) => {
              setLanguage(e.target.value);
              try {
                localStorage.setItem("amma:guide", e.target.value);
              } catch {}
            }}
          >
            {Object.entries(guides).map(([code, g]) => (
              <option key={code} value={code}>
                {g.native}
                {code !== "en" ? " · " + g.name : ""}
              </option>
            ))}
          </select>
        </label>
        <div className="landcopy">
          <div className="kicker">
            <Sun />
            {demo
              ? "Demo · simulated steps"
              : date?.toLocaleDateString("en-GB", {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                }) || "Today’s walk"}
          </div>
          <h1>Walk with Amma</h1>
          <p lang={language}>{guide.intro}</p>
          <div className="numbers">
            <Footprints />
            <b>{num(steps)}</b>{" "}
            <span lang={language}>
              / {num(goal)} {guide.steps}
            </span>
          </div>
          <div
            className="meter"
            aria-label="Daily step goal"
            role="progressbar"
            aria-valuenow={Math.min(steps, goal)}
            aria-valuemin={0}
            aria-valuemax={goal}
          >
            {[0, 1, 2].map((i) => (
              <span key={i}>
                <i
                  style={{
                    width:
                      Math.min(100, Math.max(0, (steps - interval * i) / 5)) +
                      "%",
                  }}
                />
              </span>
            ))}
          </div>
          <div className="remaining" lang={language}>
            {done
              ? guide.goal
              : gap +
                " " +
                (language === "en" && !unlocked.length
                  ? "steps to your first story"
                  : guide.more)}
          </div>
          <div className="walkbuttons" lang={language}>
            {demo ? (
              <>
                <button className="primary" onClick={w.simulate}>
                  <Footprints />
                  {done ? "Replay demo" : "+500 " + guide.steps}
                </button>
                <button onClick={w.toggleDemo} lang={language}>
                  {guide.exit}
                </button>
              </>
            ) : (
              <>
                <button
                  disabled={w.loading || !today}
                  className="primary"
                  onClick={w.active ? w.pause : w.start}
                >
                  {w.active ? <Pause fill="currentColor" /> : <Footprints />}
                  {w.loading
                    ? "Connecting…"
                    : w.active
                      ? guide.pause
                      : steps
                        ? guide.resume
                        : guide.start}
                </button>
                {!w.active && (
                  <button onClick={w.toggleDemo}>
                    <Play size={16} fill="currentColor" />
                    {guide.demo}
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </section>
      {live && controls(prompts.indexOf(prompt))}
      {live && (
        <Companion
          voice={voice}
          language={language}
          total={w.total}
          days={week.filter((key) => days[key]?.steps >= interval).length}
          stories={library.filter(
            (m) =>
              ready(m, w.total) &&
              (!m.id.startsWith("amma") || unlocked.includes(m.id)),
          )}
          quiet={() => {
            stop();
            player.current?.pause();
          }}
          record={begin}
        />
      )}
      {(demo || w.notice || w.active || w.storageError) && (
        <div className="walkstatus" role="status">
          {w.storageError
            ? "Device storage unavailable. Progress may be lost. "
            : null}
          {demo
            ? "Demo walk · Steps and sample unlocks disappear when you exit."
            : w.active
              ? "Counting motion on this phone. Keep this page visible and the screen on. Tracking pauses in the background."
              : w.notice}
        </div>
      )}
      {w.active && (
        <label className="consent">
          <input
            type="checkbox"
            checked={autoplay}
            onChange={(e) => setAutoplay(e.target.checked)}
          />
          Play new stories aloud on this page when the browser allows it
        </label>
      )}
      {incoming && !demo && (
        <button className="linkrow" onClick={relay}>
          <HeartHandshake />
          {incoming.speaker}’s relay ·{" "}
          {ready(incoming, w.total)
            ? "Story unlocked — listen"
            : interval + incoming.relayStart! - w.total + " steps left"}{" "}
          <ArrowRight />
        </button>
      )}
      <section className="today">
        <div className="trailhead" aria-live="polite">
          <h2 lang={language}>{guide.stories}</h2>
          <span>
            <Headphones />
            {unlocked.length} unlocked
          </span>
        </div>
        {chosen && (
          <div ref={storyBox}>
            <Listen
              story={chosen}
              language={language}
              key={chosen.id + current}
              player={player}
              ask={ask}
            />
          </div>
        )}
        <div className="chapters">
          {path.slice(start, start + 3).map((id, i) => {
            const index = i + start,
              m = library.find((x) => x.id === id),
              locked = index >= unlocked.length;
            const Symbol =
              (
                {
                  amma0: Waves,
                  amma1: Flower2,
                  amma2: TreeDeciduous,
                } as Record<string, typeof Waves>
              )[id] || AudioLines;
            return (
              <button
                key={index}
                disabled={locked || !m}
                aria-pressed={!locked && current === index}
                className={
                  "chapter " + (id.startsWith("amma") ? id : "personal")
                }
                onClick={() => {
                  if (index === current && player.current) {
                    storyBox.current?.scrollIntoView({ block: "nearest" });
                    void player.current.play().catch(() => {});
                  } else {
                    playNow.current = true;
                    select(index);
                  }
                }}
              >
                <span className="tile">
                  <Symbol size={29} strokeWidth={1.6} />
                </span>
                <span>
                  <small>{num((index + 1) * interval)} steps</small>
                  <strong>{m?.title || "Story removed"}</strong>
                  <small>
                    {m?.speaker}
                    {id.startsWith("amma") ? " · AI sample" : ""}
                  </small>
                </span>
                {locked ? (
                  <LockKeyhole size={17} />
                ) : (
                  <Play size={19} fill="currentColor" />
                )}
              </button>
            );
          })}
        </div>
        {unlocked.length > 3 && (
          <label>
            Revisit a milestone
            <select value={current} onChange={(e) => select(+e.target.value)}>
              {unlocked.map((id, n) => (
                <option key={n} value={n}>
                  {num((n + 1) * interval)} steps ·{" "}
                  {library.find((m) => m.id === id)?.title || "Story removed"}
                </option>
              ))}
            </select>
          </label>
        )}
      </section>
      <div className="lower">
        <div className="garland">
          <div className="trailhead">
            <h2>Your jasmine chain</h2>
            <span>
              {run} day{run !== 1 ? "s" : ""} in a row
            </span>
          </div>
          <p>Walk 500 steps to add a flower each day.</p>
          <div className="week">
            {week.map((k) => (
              <div
                key={k}
                className={k === today ? "now" : ""}
                title={k + " · " + (days[k]?.steps || 0) + " steps"}
              >
                <span className={days[k]?.steps >= interval ? "bloom" : ""}>
                  <Flower2 />
                </span>
                {k === today
                  ? "Today"
                  : new Date(k + "T12:00:00").toLocaleDateString("en-US", {
                      weekday: "short",
                    })}
              </div>
            ))}
          </div>
        </div>
        <button className="pass" onClick={relay}>
          <span className="kicker">
            <HeartHandshake />
            Family relay
          </span>
          <strong>500 steps each, one shared story</strong>
          <span>
            Pass a walk <ArrowRight size={18} />
          </span>
        </button>
      </div>
      <div className="prompt">
        <div>
          <div className="kicker">
            Day {prompts.indexOf(prompt) + 1} of 7 · Ask your family
          </div>
          <h2 lang={language}>{prompt}</h2>
        </div>
        <button
          lang={language}
          className="ink"
          onClick={() => begin(language, prompt)}
        >
          <Mic />
          {guide.record}
        </button>
      </div>
      <details className="rules">
        <summary>How walking and story unlocks work</summary>
        <p>
          Allow motion on a phone and keep this page open while you walk. Step
          counts are estimates from your phone’s movement. Each day starts at
          local midnight. Your own recordings come first, then the Tamil
          samples. Once you’ve heard the whole queue, stories repeat. You can
          always revisit your own recordings in Stories.
        </p>
        <p>
          Demo mode simulates three milestones without motion access. The sample
          narrator is fictional and AI-generated. Family clips always use the
          original recording.
        </p>
      </details>
    </>
  );
}
function Listen({
  language,
  player,
  story: m,
  ask,
}: {
  player: React.RefObject<HTMLAudioElement | null>;
  story: Memory;
  language: string;
  ask: (m: Memory) => void;
}) {
  useEffect(() => {
    const a = player.current;
    if (!a) return;
    const src = m.id.startsWith("amma")
      ? "/" + m.id + ".wav"
      : m.clip
        ? URL.createObjectURL(m.clip)
        : "";
    a.src = src;
    return () => {
      a.pause();
      a.removeAttribute("src");
      if (src.startsWith("blob:")) URL.revokeObjectURL(src);
    };
  }, [m.id, player]);
  return (
    <div className="listen">
      <div>
        <div className="kicker">
          <Check />
          Story unlocked
        </div>
        <h2>{m.title}</h2>
        <audio controls preload="metadata" ref={player} aria-label={m.title} />
        {eligible(m) && (
          <button className="text" onClick={() => ask(m)}>
            <MessagesSquare size={19} /> Ask about this story{" "}
            <ChevronRight size={16} />
          </button>
        )}
      </div>
      <div>
        <b>
          {m.speaker}
          {m.id.startsWith("amma")
            ? " · Fictional AI voice"
            : " · Original recording"}
        </b>
        <p lang={m.locale === "mixed" ? "ta" : m.locale.split("-")[0]}>
          {m.transcript}
        </p>
        {m.id.startsWith("amma") && language !== "en" && (
          <p className="nativeCaption" lang={language}>
            {guides[language].captions[Number(m.id.slice(-1))]}
          </p>
        )}
        <p>{m.translated}</p>
      </div>
    </div>
  );
}
