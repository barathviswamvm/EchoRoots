"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  AudioLines,
  LockKeyhole,
  Check,
  Footprints,
  Mic,
  Play,
  Square,
  Sparkles,
  Milestone,
} from "lucide-react";
import { queueFor } from "../lib/family-stories";
import { eligible, excerpt } from "../lib/evidence.mjs";
import {
  localStops,
  passages,
  validStops,
  routeSteps,
} from "../lib/childhood.mjs";
import type { Memory } from "../lib/archive";
import type useWalk from "./use-walk";
import { Landscape } from "./footsteps-landscape";
import { useLanguage } from "./ui";
import words from "../lib/childhood-copy.json";
import s from "./childhood.module.css";

export const trailWords = (code: string) =>
  words[code as keyof typeof words] || words.en;
type Walk = ReturnType<typeof useWalk>;
type Stop = { index: number; motif: string };
type Moment = {
  text: string;
  start: number;
  end: number;
  audio?: string;
  title?: string;
  question?: string;
};
const sampleArt: Record<string, string[]> = {
  en: ["tea", "rain", "river"],
  hi: ["hills", "village", "tea"],
  ta: ["river", "banyan", "tea"],
  te: ["hills", "banyan", "garland"],
  kn: ["banyan", "village", "home"],
  ml: ["river", "village", "rain"],
  mr: ["rain", "banyan", "river"],
  bn: ["village", "hills", "river"],
  gu: ["village", "hills", "tea"],
  or: ["banyan", "river", "tea"],
  pa: ["hills", "village", "garland"],
};
type Props = {
  walk: Walk;
  goal: number;
  mine: Memory[];
  back: () => void;
  record: () => void;
  live: boolean;
  covered: boolean;
};
export default function Childhood(props: Props) {
  const { language, copy: ui } = useLanguage(),
    t = trailWords(language);
  const [id, choose] = useState("");
  const choices = props.walk.demo
    ? []
    : props.mine.filter(
        (m) =>
          m.relayStart === undefined && eligible(m) && passages(m.words).length,
      );
  const selected = choices.find((m) => m.id === id);
  return (
    <section className={s.panel} data-childhood="" lang={language}>
      <header className={s.head}>
        <button onClick={props.back} aria-label={t.back}>
          <ArrowLeft size={20} />
        </button>
        <div>
          <h1>{t.title}</h1>
          <p>{t.intro}</p>
        </div>
      </header>
      {choices.length > 0 && (
        <label className={s.select}>
          {ui("Stories")}
          <select
            data-source=""
            value={selected?.id || ""}
            onChange={(e) => choose(e.currentTarget.value)}
          >
            <option value="">
              {ui("Try demo")} {ui("· Fictional sample")}
            </option>
            {choices.map((m) => (
              <option key={m.id} value={m.id}>
                {m.title || m.speaker} · {m.locale}
              </option>
            ))}
          </select>
        </label>
      )}
      <Path
        key={[
          language,
          selected?.id || "sample",
          props.walk.today,
          props.goal,
        ].join("/")}
        {...props}
        memory={selected}
      />
      {!props.walk.demo && (
        <footer className={s.foot}>
          <p>{t.save}</p>
          <button
            onClick={() => {
              props.walk.pause();
              props.record();
            }}
          >
            <Mic size={18} />
            {ui("Record")}
          </button>
        </footer>
      )}
    </section>
  );
}
function Path({
  memory,
  goal,
  walk,
  live,
  covered,
}: Props & { memory?: Memory }) {
  const { language, copy: ui } = useLanguage(),
    t = trailWords(language);
  const sample = !memory;
  const parts: Moment[] = useMemo(
    () =>
      memory
        ? passages(memory.words)
        : queueFor(language).map((item) => ({
            audio: item.audio,
            title: item.title,
            question: item.question,
            text: item.words.map((w) => w.text).join(" "),
            start: 0,
            end: item.seconds,
          })),
    [language, memory],
  );
  const initial = useMemo(
    () =>
      memory
        ? localStops(parts.length)
        : parts.map((_, index) => ({
            index,
            motif: sampleArt[language][index],
          })),
    [memory, parts, language],
  );
  const [picked, setPicked] = useState<Stop[] | null>(null),
    [consent, allow] = useState(false),
    [status, setStatus] = useState<"busy" | "error" | "idle">("idle");
  const stops: Stop[] = picked || initial;
  const [preview, setPreview] = useState<number | null>(null),
    [manual, select] = useState<{ index: number; through: number } | null>(
      null,
    );
  const [playing, heard] = useState(-1),
    [audioError, warn] = useState(false);
  const [clips, setClips] = useState<string[]>([]),
    [failed, fail] = useState(false);
  const nodes = useRef<(HTMLAudioElement | null)[]>([]);
  const abort = useRef<AbortController | null>(null);
  const marks = routeSteps(stops.length, goal);
  const demo = sample && preview !== null;
  const today = walk.days[walk.today]?.steps || 0;
  const count = demo ? marks[preview] : today;
  const through = marks.filter((n) => n <= count).length - 1;
  const current =
    manual && manual.through === through ? manual.index : Math.max(0, through);
  const here = stops[current],
    part = parts[here.index],
    unlocked = through >= current;
  const fmt = (n: number) => n.toLocaleString(language + "-IN");
  const at = (n: number) => fmt(n) + " " + ui("steps");
  function stop() {
    nodes.current.forEach((el) => el?.pause());
    heard(-1);
  }
  useEffect(() => {
    const players = nodes.current;
    const quiet = () => {
      if (document.hidden) players.forEach((el) => el?.pause());
    };
    document.addEventListener("visibilitychange", quiet);
    return () => {
      abort.current?.abort();
      players.forEach((el) => el?.pause());
      document.removeEventListener("visibilitychange", quiet);
    };
  }, []);
  useEffect(() => {
    if (covered) stop();
  }, [covered]);
  useEffect(() => {
    if (!memory?.clip) return;
    const clip = memory.clip;
    let active = true;
    const urls: string[] = [];
    fail(false);
    Promise.all(stops.map(({ index }) => excerpt(clip, parts, index, index)))
      .then((rows) => {
        if (!active) return;
        rows.forEach((row, i) => {
          urls[stops[i].index] = URL.createObjectURL(row.audio);
        });
        setClips(urls);
      })
      .catch(() => {
        if (active) fail(true);
      });
    return () => {
      active = false;
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [memory, parts, stops]);
  function play(index: number, limit = through, restart = false) {
    const el = nodes.current[index];
    stop();
    warn(false);
    if (index > limit || !el || covered) return;
    if (!restart && playing === index && index === current) return;
    el.currentTime = 0;
    void el.play().catch((e) => {
      if (e?.name !== "AbortError") warn(true);
    });
  }
  function jump(index: number) {
    if (index > through) return;
    select({ index, through });
    play(index);
  }
  function previewNext() {
    if (!sample || walk.active) return;
    const next = demo ? preview + 1 : 0;
    stop();
    select(null);
    if (next >= stops.length) {
      setPreview(null);
      return;
    }
    setPreview(next);
    play(next, next, true);
  }
  async function curate() {
    if (!consent || !memory || status === "busy") return;
    const controller = new AbortController();
    abort.current = controller;
    setStatus("busy");
    try {
      const res = await fetch("/api/childhood", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-echo-request": "story",
        },
        signal: controller.signal,
        body: JSON.stringify({
          consent: true,
          passages: parts.map((p) => p.text),
        }),
      });
      if (!res.ok) throw Error();
      const chosen = validStops((await res.json()).stops, parts.length);
      if (!chosen) throw Error();
      if (controller.signal.aborted) return;
      stop();
      select(null);
      setClips([]);
      setPicked(chosen);
      setStatus("idle");
    } catch {
      if (!controller.signal.aborted) setStatus("error");
    }
  }
  const currentAudio = part.audio || clips[here.index];
  return (
    <>
      <div className={s.grid} data-current={current} data-demo={String(demo)}>
        <div className={s.stage}>
          <Landscape
            detail={sample ? language + "-" + here.index : undefined}
            key={here.motif}
            motif={here.motif}
            moving={playing !== -1 || walk.active}
          />
          <span className={s.tag}>
            {demo ? ui("Demo · simulated steps") : ui("Today’s walk")}
          </span>
          <div className={s.track}>
            <div className={s.tally}>
              <Footprints size={18} />
              {fmt(count)} / {at(goal)}{" "}
              <span>{Math.min(100, Math.floor((count * 100) / goal))}%</span>
            </div>
            <div className={s.rail} aria-hidden>
              <i style={{ width: Math.min(100, (count * 100) / goal) + "%" }} />
            </div>
            <div
              className={s.markers}
              style={
                marks.length === 2 ? { width: "calc(50% + 22px)" } : undefined
              }
            >
              {stops.map((a, i) => (
                <button
                  key={i}
                  data-step={marks[i]}
                  aria-pressed={current === i}
                  onClick={() => jump(i)}
                  disabled={i > through || (!sample && !clips[a.index])}
                >
                  <i>
                    {i > through ? (
                      <LockKeyhole size={15} />
                    ) : playing === i ? (
                      <AudioLines size={17} />
                    ) : current === i ? (
                      <Play size={15} />
                    ) : (
                      <Check size={15} />
                    )}
                  </i>
                  {fmt(marks[i])}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className={s.scene}>
          <div aria-live="polite">
            <div className={s.eyebrow}>
              <Milestone size={17} />
              {fmt(current + 1)} / {fmt(stops.length)}{" "}
              <span>
                {sample
                  ? ui("· Fictional sample")
                  : picked
                    ? "Sarvam 105B"
                    : t.local}
              </span>
            </div>
            <h2 lang={memory?.locale}>
              {part.title || memory?.title || memory?.speaker || t.yours}
            </h2>
            {unlocked && (
              <blockquote lang={memory?.locale}>“{part.text}”</blockquote>
            )}
            {unlocked && !sample && (
              <small>
                {part.start.toFixed(2)} – {part.end.toFixed(2)} s · {t.yours}
              </small>
            )}
            {!demo && through < marks.length - 1 && (
              <p className={s.next}>
                {t.next} · {at(marks[through + 1])}
              </p>
            )}
          </div>
          <div className={s.actions}>
            {unlocked && (
              <button
                className={s.primary}
                data-play-stop=""
                disabled={!currentAudio}
                onClick={() => play(current)}
              >
                {playing === current ? (
                  <>
                    <Square size={16} />
                    {ui("Stop")}
                  </>
                ) : (
                  <>
                    <AudioLines size={18} />
                    {sample ? ui("Listen") : ui("Play original recording")}
                  </>
                )}
              </button>
            )}
            {sample && !walk.active && (
              <button
                className={s.try}
                data-preview-stop=""
                onClick={previewNext}
              >
                {!demo
                  ? ui("Try demo")
                  : preview === stops.length - 1
                    ? ui("End preview")
                    : t.tryNext}
                <ArrowRight size={17} />
              </button>
            )}
            {!demo && !walk.demo && (
              <button
                data-child-walk=""
                disabled={walk.loading || !walk.today}
                onClick={() => {
                  if (walk.active) walk.pause();
                  else void walk.start();
                }}
              >
                <Footprints size={17} />
                {walk.active ? ui("Pause walk") : ui("Start walking")}
              </button>
            )}
          </div>
          {(audioError || failed) && (
            <p role="alert">
              {ui("Audio unavailable. Try again or follow the text.")}
            </p>
          )}
          {walk.notice && !demo && <p role="status">{ui(walk.notice)}</p>}
          {unlocked && part.question && (
            <p className={s.prompt}>{part.question}</p>
          )}
        </div>
      </div>
      {stops.map(({ index }, i) => (
        <audio
          hidden
          key={index}
          ref={(el) => {
            nodes.current[i] = el;
          }}
          preload="none"
          src={parts[index].audio || clips[index] || undefined}
          onPlaying={() => heard(i)}
          onPause={() => heard((n) => (n === i ? -1 : n))}
          onEnded={() => heard((n) => (n === i ? -1 : n))}
        />
      ))}
      {memory &&
        live &&
        !picked &&
        parts.length <= 24 &&
        parts.every((p) => p.text.length <= 650) &&
        parts.map((p) => p.text).join("").length <= 4500 && (
          <div className={s.curate}>
            <label>
              <input
                type="checkbox"
                checked={consent}
                disabled={status === "busy"}
                onChange={(e) => allow(e.target.checked)}
              />
              {t.consent}
            </label>
            <button
              data-curate=""
              disabled={!consent || status === "busy"}
              onClick={curate}
            >
              <Sparkles size={18} />
              {status === "busy"
                ? "…"
                : status === "error"
                  ? ui("Try again")
                  : t.choose}{" "}
              · Sarvam 105B
            </button>
            {status === "error" && (
              <p role="status">
                {ui("Couldn’t send. Try again.")} · {t.local}
              </p>
            )}
          </div>
        )}
    </>
  );
}
