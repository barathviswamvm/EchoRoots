"use client";
import { openTomorrow } from "./return-link";
import { tomorrowCopy } from "./tomorrow";
import { useCopy, useLanguage } from "./ui";
import { familyWeekTitle } from "./family-week";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AudioLines,
  Activity,
  CircleCheck,
  Footprints,
  Headphones,
  Sun,
  Vibrate,
  Pause,
  Play,
  RotateCcw,
  Square,
  Timer,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import type useWalk from "./use-walk";
import { guides } from "../lib/guides";
import { playReply } from "../lib/conversation";
import Proof, { operations, type ProofItem } from "./proof";
import {
  clock,
  cues,
  durations,
  phases,
  paceCheck,
  sessionCadence,
  sessionStats,
  workoutAt,
  workoutCue,
} from "../lib/workout.mjs";
import "./workout.css";
import { AfterNote } from "./after-note";
import { afterNote } from "../lib/walking-impact.mjs";
import futureLabels from "../lib/future-copy.json";
import { Recap } from "./pace-guide";
import VoiceGoal from "./voice-goal";
import goalLabels from "../lib/impact-copy.json";
import { movement, validGoal } from "../lib/fitness.mjs";
import { logRoutine } from "../lib/routine.mjs";
import { walkCopy, intent } from "../lib/walk-talk.mjs";
import type { Memory } from "../lib/archive";
import WalkTalk from "./walk-talk";
import EncourageRest from "./encourage-rest";
import { outdoorCopy } from "../lib/outdoor-copy.mjs";
import { directGoal, goalSpeech } from "../lib/voice-goal.mjs";
import { restWords } from "../lib/encourage-copy.mjs";
import {
  aboveUsual,
  easyWindow,
  intervalPreview,
  usualRhythm,
} from "../lib/comfort-coach.mjs";
import comfort from "../lib/comfort-coach.json";
import comfortStyle from "./comfort-coach.module.css";
import { Leaf } from "lucide-react";
import Mira from "./mira";
import type { Family } from "./family";
import FamilyWorkout, { useWorkoutWords } from "./family-workout";
import { HeartHandshake, ChevronRight } from "lucide-react";

type Props = {
  dailyGoal: number;
  cm: number;
  restDay: boolean;
  family: Family;
  walk: ReturnType<typeof useWalk>;
  language: string;
  onClose: () => void;
  saveGoal?: (goal: number) => void;
  saveError?: boolean;
  duration?: number;
  stories: Memory[];
  liveVoice: boolean;
  agent: boolean;
  record: (lang: string, topic: string) => void;
};
type Screen = "setup" | "running" | "paused" | "summary";

function useVoice() {
  const context = useRef<AudioContext | null>(null),
    pending = useRef<AbortController | null>(null);
  const [proof, log] = useState<ProofItem[]>([]);
  const [source, show] = useState("");
  const cache = useRef(new Map<string, Blob>());
  const stop = useCallback(() => {
    pending.current?.abort();
    pending.current = null;
    show("");
  }, []);
  function unlock() {
    try {
      const ctx = (context.current ??= new AudioContext());
      void ctx.resume().catch(() => {});
    } catch {
      /* Local speech or captions remain available. */
    }
  }
  useEffect(
    () => () => {
      stop();
      void context.current?.close();
      context.current = null;
    },
    [stop],
  );
  const speak = useCallback(
    async (language: string, cue: string) => {
      stop();
      if (document.hidden) return;
      const controller = new AbortController();
      const { signal } = controller;
      pending.current = controller;
      const ctx = context.current;
      const key = language + ":" + cue;
      const deadline = setTimeout(() => controller.abort(), 5800);
      try {
        if (!ctx) throw Error();
        let clip = cache.current.get(key);
        if (!clip) {
          show("Loading voice…");
          const res = await fetch("/api/workout", {
            method: "POST",
            signal,
            headers: {
              "Content-Type": "application/json",
              "x-echo-request": "story",
            },
            body: JSON.stringify({ language, cue }),
          });
          if (!res.ok) throw Error();
          clip = await res.blob();
          signal.throwIfAborted();
          cache.current.set(key, clip);
          log(operations(res));
        }
        clearTimeout(deadline);
        show("Bulbul");
        await playReply(ctx, clip, signal);
      } catch {
        if (pending.current !== controller || document.hidden) return;
        show("Captions only");
        try {
          const synth = window.speechSynthesis;
          const local = synth
            ?.getVoices()
            .find(
              (v) => v.localService && v.lang.split(/[-_]/)[0] === language,
            );
          if (!local) return;
          const utterance = new SpeechSynthesisUtterance(
            workoutCue(language, cue),
          );
          const fallback = new AbortController();
          pending.current = fallback;
          fallback.signal.addEventListener("abort", () => synth.cancel(), {
            once: true,
          });
          utterance.voice = local;
          utterance.lang = local.lang;
          utterance.onerror = () => {
            if (!fallback.signal.aborted) show("Captions only");
          };
          synth.speak(utterance);
          show("Device voice");
        } catch {
          show("Captions only");
        }
      } finally {
        clearTimeout(deadline);
      }
    },
    [stop],
  );
  return { unlock, speak, stop, proof, source };
}

function Dial({
  part,
  phaseName,
  label,
}: {
  part: ReturnType<typeof workoutAt>;
  label: string;
  phaseName: string;
}) {
  const ui = useCopy();

  const current = part.elapsed / part.total;
  const progress = Math.floor(current * 100);
  return (
    <div
      className="woDial"
      role="progressbar"
      aria-label={ui("Workout progress")}
      aria-valuenow={progress}
      aria-valuetext={
        progress +
        ui(" percent, ") +
        clock(part.left) +
        ui(" left in ") +
        ui(phaseName)
      }
    >
      <svg viewBox="0 0 240 240" aria-hidden="true">
        <defs>
          <linearGradient id="woSun">
            <stop stopColor="#ffeaa2" />
            <stop offset="1" stopColor="#ff9564" />
          </linearGradient>
        </defs>
        <circle
          cx="120"
          cy="120"
          r="108"
          stroke="#ffffff25"
          strokeWidth="11"
          fill="none"
        />
        <circle
          cx="120"
          cy="120"
          r="108"
          stroke="url(#woSun)"
          strokeWidth="11"
          fill="none"
          strokeLinecap="round"
          transform="rotate(-90 120 120)"
          pathLength={100}
          strokeDasharray={current * 100 + " 101"}
        />
        {[0, 0.2, 0.8].map((f) => (
          <circle
            key={f}
            cx="120"
            cy="12"
            r="4"
            fill={current >= f ? "#173f36" : "#f9dda1"}
            transform={"rotate(" + 360 * f + " 120 120)"}
          />
        ))}
        <circle
          cx="120"
          cy="12"
          r="6"
          fill="#fff9e8"
          stroke="#f7b164"
          strokeWidth="2"
          transform={"rotate(" + 360 * current + " 120 120)"}
        />
        {Array.from({ length: 60 }, (_, i) => (
          <path
            key={i}
            d={i % 5 ? "M120 23v2" : "M120 23v6"}
            stroke="#fdf3cc72"
            transform={"rotate(" + 6 * i + " 120 120)"}
          />
        ))}
      </svg>
      <span>{ui(label)}</span>
      <b>{clock(part.left)}</b>
      <small>{ui("left in this phase")}</small>
    </div>
  );
}

export default function Workout({
  dailyGoal,
  cm,
  restDay,
  family,
  walk,
  language,
  onClose,
  duration = 10,
  saveGoal,
  saveError,
  stories,
  liveVoice,
  agent,
  record,
}: Props) {
  const ui = useCopy();

  const modal = useRef<HTMLDialogElement>(null);
  const [minutes, pick] = useState(
    durations.includes(duration) ? duration : 10,
  );
  const [lang, setLang] = useState(
    Object.hasOwn(cues, language) ? language : "en",
  );
  useEffect(() => {
    if (Object.hasOwn(cues, language)) setLang(language);
  }, [language]);
  const [spoken, setSpoken] = useState("");
  const [request, setRequest] = useState<{
    sample: boolean;
    easy: boolean;
  } | null>(null);
  const [voiceOpen, exposeVoice] = useState(walk.active);
  const [sessionGoal, goalForSession] = useState<number | null>(null);
  const [voice, enable] = useState(true);
  const [screen, setScreen] = useState<Screen>("setup");
  const [talk, chat] = useState(false);
  const [easySince, ease] = useState<number | null>(null);
  const [recoveries, setRecoveries] = useState<
    { start: number; end: number }[]
  >([]);
  const [comfortableUntil, holdUntil] = useState(0);
  const gentle = easySince !== null;
  const [resting, offerRest] = useState(false);
  const [rehearse, reflect] = useState(false);
  const words = walkCopy(lang);
  const [preview, simulate] = useState(false);
  const [seconds, tick] = useState(0);
  const elapsed = useRef(seconds);
  elapsed.current = seconds;
  const selectEasy = () => ease((prior) => prior ?? elapsed.current);
  const measured = useRef(sessionStats(null, null));
  const start = useRef<{
    days: typeof walk.days;
    date: string;
    prior: typeof measured.current;
  }>({
    prior: sessionStats(null, null),
    days: {},
    date: "",
  });
  const warm = useRef(sessionStats(null, null)),
    [check, choose] = useState("");
  const { unlock, stop, speak, source, proof } = useVoice();
  const familyWords = useWorkoutWords();
  const appLanguage = useLanguage().language;
  const finishLang = lang as keyof typeof futureLabels;
  const after = afterNote(walk.days[walk.today], dailyGoal, restDay);
  const outside = outdoorCopy(appLanguage);
  const [outdoor, switchMode] = useState(false);
  const [buzz, vibrate] = useState(false);
  const [canBuzz, support] = useState(false);
  const [proposal, propose] = useState<{
    text: string;
    goal: number;
    saved: boolean;
  } | null>(null);
  const review = useRef<HTMLDivElement>(null);
  useEffect(() => {
    support(typeof navigator.vibrate === "function");
  }, []);
  useEffect(() => {
    if (proposal) review.current?.scrollIntoView({ block: "center" });
  }, [proposal]);
  const [playing, setPlaying] = useState(false);
  const [drafting, setDrafting] = useState(false);
  const noteFocus = useRef(false);
  const notePlaying = useCallback(
    (value: boolean) => {
      noteFocus.current = value;
      if (value) {
        window.dispatchEvent(new Event("workout:yield-audio"));
        stop();
        chat(false);
      }
      setPlaying(value);
    },
    [stop],
  );
  const part = workoutAt(minutes, seconds);
  const phase = phases[part.index];
  const running = screen === "running",
    paused = screen === "paused",
    setup = screen === "setup",
    summary = screen === "summary";
  // Publish the last few steps even when the walker stops between refreshes.
  const syncAtStop = useRef(family.sync);
  syncAtStop.current = family.sync;
  useEffect(() => {
    if (preview || !family.partner || !(paused || summary)) return;
    const timer = setTimeout(() => void syncAtStop.current(true), 350);
    return () => clearTimeout(timer);
  }, [paused, summary, preview, family.partner?.id]);
  const previous = start.current.date;
  const today = sessionStats(
    walk.days[walk.today],
    start.current.days[walk.today],
  );
  if (previous && previous !== walk.today) {
    const yesterday = sessionStats(
      walk.days[previous],
      start.current.days[previous],
    );
    today.steps += yesterday.steps;
    today.movingMs += yesterday.movingMs;
    today.intervals += yesterday.intervals;
  }
  // Exclude changes from other tabs while paused. Resume from the current
  // daily counters only after we have our next confirmed walking rhythm.
  const moving = today.steps > 0;
  const combined = {
    steps: start.current.prior.steps + today.steps,
    movingMs: start.current.prior.movingMs + today.movingMs,
    intervals: start.current.prior.intervals + today.intervals,
  };
  const live = running && !preview && walk.active;
  useEffect(() => {
    if (live) measured.current = combined;
  }, [live, combined]);

  const usual = useMemo(
    () => (preview ? null : usualRhythm(walk.days, walk.today)),
    [preview, walk.days, walk.today],
  );
  const comfortWords = comfort[lang as keyof typeof comfort] ?? comfort.en;
  const recovery = recoveries.at(-1);
  const recovering = !!recovery && recovery.end > seconds && !gentle;
  const simulation = intervalPreview(
    part.total,
    seconds,
    easySince,
    recoveries,
  );
  const stats = preview
    ? {
        steps: simulation.steps,
        intervals: 0,
        movingMs: 0,
      }
    : live
      ? combined
      : measured.current;
  const cadence = preview ? simulation.cadence : sessionCadence(stats);
  const faster = !preview && aboveUsual(usual, cadence, stats.intervals);
  const still = !preview && (walk.autoPaused || !moving);
  const active = running && (preview || (walk.active && !still));
  const stage = part.done ? 3 : part.index;
  const priorStage = useRef(stage);
  useEffect(() => {
    const previous = priorStage.current;
    priorStage.current = stage;
    if (
      !canBuzz ||
      !buzz ||
      !outdoor ||
      !active ||
      document.hidden ||
      previous >= stage
    )
      return;
    // Vibration is optional. The visible phase, timer and speech always work
    // independently of OS support and device preferences.
    try {
      navigator.vibrate(stage === 3 ? [110, 70, 110] : 95);
    } catch {
      support(false);
    }
  }, [outdoor, canBuzz, buzz, stage, active]);
  const tracking = useRef(false);
  const pauseWalk = walk.pause;
  const pause = useCallback(() => {
    if (tracking.current) pauseWalk();
    tracking.current = false;
    stop();
    chat(false);
    setScreen((s) => (s === "running" ? "paused" : s));
  }, [pauseWalk, stop]);
  useEffect(() => {
    const dialog = modal.current!;
    dialog.showModal();
    document
      .querySelectorAll<HTMLMediaElement>("main audio")
      .forEach((a) => a.pause());
    const hide = () => {
      if (document.hidden) pause();
    };
    document.addEventListener("visibilitychange", hide);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      if (tracking.current) pauseWalk();
      dialog.close();
    };
  }, [pause, pauseWalk]);

  useEffect(() => {
    if (active) {
      const speed = preview && !talk ? minutes * 2 : 1;
      let last = performance.now();
      const timer = setInterval(() => {
        const now = performance.now();
        const delta = ((now - last) / 1000) * speed;
        last = now;
        tick((t) => Math.min(minutes * 60, t + delta));
      }, 200);
      return () => clearInterval(timer);
    }
  }, [active, minutes, preview, talk]);

  useEffect(() => {
    if (!running) return;
    if (!preview && !walk.loading && !walk.active) {
      pause();
      return;
    }
    if (part.done) {
      if (tracking.current) pauseWalk();
      tracking.current = false;
      chat(false);
      setScreen("summary");
    }
  }, [
    part.done,
    walk.active,
    walk.loading,
    pause,
    pauseWalk,
    preview,
    running,
  ]);

  useEffect(() => {
    if (!running) return;
    if (part.index === 0) warm.current = stats;
    // Sample the pace once for speech. Near the threshold the live prompt
    // can change on every step, but it must not interrupt a spoken cue.
    if (part.index === 1 && !check && part.elapsed >= part.total / 2)
      choose(preview ? "lift" : faster ? "ease" : paceCheck(warm.current, stats));
  }, [check, running, part.index, part.elapsed, part.total, preview, faster, stats]);

  const cue =
    summary || part.done
      ? part.done
        ? "done"
        : ""
      : (gentle || recovering) && phase.key === "brisk"
        ? "cool"
        : phase.key === "brisk" && check
          ? recoveries.length
            ? "steady"
            : check
          : phase.key;
  const audible =
    voice &&
    !talk &&
    !rehearse &&
    ((running && (preview || walk.active) && (preview || !walk.autoPaused)) ||
      summary)
      ? cue
      : "";
  useEffect(() => {
    if (audible && !noteFocus.current) void speak(lang, audible);
    else stop();
    return stop;
  }, [audible, lang, speak, stop]);
  function restNow(command?: string) {
    const goal = command && directGoal(lang, command);
    if (command && typeof goal === "number")
      propose({ text: command, goal, saved: false });
    offerRest(true);
    pause();
  }
  function begin(demo: boolean, confirmed?: number, slow = false) {
    if (!paused) {
      goalForSession(confirmed ?? null);
      if (confirmed && !demo && saveGoal) {
        saveGoal(confirmed);
        if (slow) logRoutine({ effort: "easy" });
      }
      setRequest(null);
      setSpoken("");
    }
    propose(null);
    offerRest(false);
    stop();
    if (voice) unlock();
    if (!paused) {
      tick(0);
      ease(slow ? 0 : null);
      setRecoveries([]);
      holdUntil(0);
      choose("");
      measured.current = sessionStats(null, null);
      warm.current = sessionStats(null, null);
    }
    start.current = {
      days: walk.days,
      date: walk.today,
      prior: measured.current,
    };
    simulate(demo);
    tracking.current = !demo;
    if (demo) {
      if (walk.active || walk.loading) pauseWalk();
    } else if (!walk.active) void walk.start();
    setScreen("running");
  }
  function finish() {
    pause();
    setScreen("summary");
  }
  function close() {
    if (running) {
      pause();
      return;
    }
    if (paused) {
      if (drafting) return;
      finish();
      return;
    }
    stop();
    onClose();
  }
  const voiceToggle = (
    <button
      className="woSound"
      aria-pressed={voice}
      aria-label={ui("Voice coaching")}
      onClick={() => {
        if (!voice) unlock();
        enable(!voice);
      }}
    >
      {voice ? <Volume2 size={18} /> : <VolumeX size={18} />}{" "}
      {voice ? ui("Voice on") : ui("Captions")}
    </button>
  );
  useEffect(() => {
    if (setup || summary || running) {
      modal.current?.scrollTo({ top: 0 });
      modal.current
        ?.querySelector<HTMLElement>("#wo-title")
        ?.focus({ preventScroll: true });
    }
  }, [setup, summary, running]);
  const title = setup
    ? "Your guided walk"
    : summary
      ? preview
        ? part.done
          ? "Preview complete"
          : "Preview ended"
        : part.done
          ? "Walk complete"
          : "Workout ended"
      : (gentle || recovering) && phase.key === "brisk"
        ? words.easy
        : phase.name;
  const hint =
    !preview && walk.notice && paused
      ? walk.notice
      : paused
        ? "Your timer has stopped. Resume when ready."
        : !preview && walk.loading
          ? "Waiting for motion access…"
          : !preview && walk.autoPaused
            ? "Timer paused. Start walking to continue."
            : workoutCue(lang, cue);
  const alert = paused || (!preview && (walk.autoPaused || walk.loading));
  return (
    <dialog
      className={[
        "wo",
        outdoor && "woOutdoor",
        (talk || (paused && resting)) && "talking",
        !setup && !summary && (family.partner || preview) && "woDuet",
      ]
        .filter(Boolean)
        .join(" ")}
      ref={modal}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      aria-labelledby="wo-title"
    >
      <div className="woBar">
        <span>
          <Headphones size={17} />
          {!setup && preview
            ? ui("Preview · ") + (talk ? 1 : minutes * 2) + "×"
            : family.partner
              ? familyWords[0]
              : ui("Guided workout")}
        </span>
        {setup || summary ? (
          <button
            className="woClose"
            aria-label={ui("Close workout")}
            onClick={close}
          >
            <X size={20} />
          </button>
        ) : (
          voiceToggle
        )}
      </div>
      {!summary && (
        <div className="woMode">
          <button
            type="button"
            data-outdoor-toggle=""
            aria-pressed={outdoor}
            onClick={() => switchMode(!outdoor)}
          >
            <Sun size={20} />
            <span>{outside.title}</span>
            <i aria-hidden="true" />
          </button>
          {outdoor && canBuzz && (
            <button
              type="button"
              data-outdoor-vibrate=""
              aria-pressed={buzz}
              onClick={() => vibrate(!buzz)}
            >
              <Vibrate size={18} />
              <span>{outside.buzz}</span>
              <i aria-hidden="true" />
            </button>
          )}
        </div>
      )}
      {setup ? (
        <div className="woSetup">
          <div className="woIntro">
            <h2 id="wo-title" tabIndex={-1}>
              {ui(title)}
            </h2>
            <p>{ui("Find your rhythm.")}</p>
          </div>
          <details
            className="woVoiceSetup"
            data-setup-voice=""
            open={voiceOpen}
            onToggle={(e) => exposeVoice(e.currentTarget.open)}
          >
            <summary>
              {
                (goalLabels[lang as keyof typeof goalLabels] || goalLabels.en)
                  .voice
              }{" "}
              · {guides[lang].native}
            </summary>
            {voiceOpen && (
              <>
                <VoiceGoal
                  locale={lang}
                  draft={spoken}
                  example={outdoorCopy(lang).example}
                  reset={() => setRequest(null)}
                  onReview={(text, sample) =>
                    setRequest({
                      sample,
                      easy: sample || intent(text, lang) === "rest",
                    })
                  }
                  onDraft={setSpoken}
                />
                {!request?.sample && (
                  <label className="woSpokenEdit">
                    {ui("Daily step goal")}
                    <input
                      inputMode="numeric"
                      type="text"
                      maxLength={5}
                      placeholder="50–50000"
                      value={spoken}
                      onChange={(e) => {
                        setSpoken(e.target.value.replace(/[^0-9]/g, ""));
                        setRequest({
                          sample: false,
                          easy: request?.easy ?? false,
                        });
                      }}
                    />
                  </label>
                )}
                {request && validGoal(Number(spoken)) && (
                  <>
                    {request.easy && (
                      <p>
                        <Leaf size={16} /> {ui("Easy")}
                      </p>
                    )}
                    {request.sample ? (
                      <button
                        type="button"
                        data-voice-preview=""
                        onClick={() =>
                          begin(true, Number(spoken), request.easy)
                        }
                      >
                        {ui("Preview in 30s")} · {spoken} {ui("steps")}
                      </button>
                    ) : restDay ? (
                      <p>{ui("Keep my rest day")}</p>
                    ) : (
                      saveGoal && (
                        <button
                          type="button"
                          data-voice-confirm=""
                          onClick={() =>
                            begin(false, Number(spoken), request.easy)
                          }
                        >
                          {outside.save} · {ui("Start walking")}
                        </button>
                      )
                    )}
                  </>
                )}
              </>
            )}
          </details>
          <div
            className="woTimes"
            role="group"
            aria-label={ui("Workout length")}
          >
            {durations.map((n) => (
              <button
                key={n}
                aria-pressed={n === minutes}
                onClick={() => pick(n)}
              >
                {n} {ui("min")}
              </button>
            ))}
          </div>
          <div className="woPlan">
            {phases.map((p) => (
              <div key={p.key}>
                <span>{ui(p.name)}</span>
                <b>
                  {minutes * p.fraction} {ui("min")}
                </b>
              </div>
            ))}
          </div>
          <div className="woOptions">
            <label>
              <span>{ui("Coach language")}</span>
              <select
                value={lang}
                onChange={(e) => {
                  setLang(e.target.value);
                  setRequest(null);
                  setSpoken("");
                }}
              >
                {Object.keys(cues).map((key) => (
                  <option key={key} value={key} lang={key}>
                    {guides[key].native}
                  </option>
                ))}
              </select>
            </label>
            {voiceToggle}
          </div>
          <button
            className="fwPartner"
            onClick={() => {
              close();
              family.open();
            }}
          >
            <HeartHandshake size={22} />
            <span>
              <b>
                {family.partner
                  ? ui("You & ") + family.partner.name
                  : ui("Walk with family")}
              </b>
              <small>{family.partner ? familyWords[6] : familyWords[0]}</small>
            </span>
            <ChevronRight size={17} />
          </button>
          <p className="woNote">
            {voice
              ? ui(
                  "Sarvam Bulbul speaks fixed cues. Only the language and cue ID are sent.",
                )
              : ui("Follow the captions in your chosen language.")}{" "}
            {ui("Keep the screen on. Stop if you feel uncomfortable.")}
          </p>
          {walk.demo ? (
            <button className="woGo" onClick={walk.toggleDemo}>
              {ui("Exit demo to walk")}
            </button>
          ) : (
            <button
              className="woGo"
              disabled={!walk.today || walk.loading}
              onClick={() => begin(false)}
            >
              <Play size={17} fill="currentColor" />
              {ui("Start workout")}
            </button>
          )}
          <button className="woAlt" onClick={() => begin(true)}>
            <Timer size={18} />
            {ui("Preview in 30s")}
          </button>
          <small>
            {walk.active ? ui("Preview pauses step tracking. ") : ""}
            {ui("Simulated steps never count.")}
          </small>
        </div>
      ) : (
        <>
          {sessionGoal !== null && (
            <div className="woSessionGoal" data-session-goal={sessionGoal}>
              {goalSpeech(lang, sessionGoal)}
            </div>
          )}
          <div className={"woLive" + (summary ? " woFinished" : "")}>
            <h2 id="wo-title" tabIndex={-1}>
              {ui(title)}
            </h2>
            {summary ? (
              <CircleCheck size={66} strokeWidth={1.4} />
            ) : outdoor ? (
              <div data-outdoor-stats="" className="woOutdoorStats">
                <b>{stats.steps.toLocaleString(appLanguage + "-IN")}</b>
                <span>
                  <Footprints size={18} />
                  {ui("Steps")}
                </span>
                <div>
                  <span role="status">
                    {paused
                      ? ui("Paused")
                      : !preview && walk.autoPaused
                        ? ui("Resting")
                        : ui("Phase ") + (part.index + 1) + ui(" of 3")}
                  </span>
                  <strong role="timer">{clock(part.left)}</strong>
                  <span>{ui("left in this phase")}</span>
                </div>
              </div>
            ) : (
              <Dial
                part={part}
                phaseName={title}
                label={
                  paused
                    ? ui("Paused")
                    : !preview && walk.autoPaused
                      ? ui("Resting")
                      : ui("Phase ") + (part.index + 1) + ui(" of 3")
                }
              />
            )}
            <div className="woTrack">
              {phases.map((p, i) => (
                <div
                  key={p.key}
                  aria-current={i === part.index ? "step" : undefined}
                  data-active={i <= part.index}
                >
                  <i />
                  {(gentle || recovering) && !setup && p.key === "brisk"
                    ? words.easy
                    : ui(p.name)}
                </div>
              ))}
            </div>
            <div className="woStats">
              <div>
                <b>{stats.steps.toLocaleString(appLanguage + "-IN")}</b>
                <span>
                  <Footprints size={14} />
                  {ui("Steps")}
                </span>
              </div>
              <div>
                <b>{clock(Math.floor(seconds))}</b>
                <span>
                  <Timer size={14} />
                  {ui("Elapsed")}
                </span>
              </div>
              <div>
                <b>
                  {preview && summary
                    ? seconds
                      ? Math.round((stats.steps * 60) / seconds)
                      : "—"
                    : (cadence ?? "—")}
                </b>
                <span>
                  <Activity size={14} />
                  {ui("Steps/min")}
                </span>
              </div>
            </div>
          </div>
          {!summary &&
            !talk &&
            !playing &&
            !gentle &&
            phase.key === "brisk" &&
            (recovering ||
              (active &&
                seconds >= part.total * 0.3 &&
                seconds >= comfortableUntil &&
                part.left >= 15)) && (
              <section
                className={comfortStyle.box}
                data-recovering={recovering}
                lang={lang}
                aria-label={comfortWords[0]}
              >
                {recovering ? (
                  <>
                    <b>
                      {comfortWords[4]} · {clock(Math.min(60, recovery.end - seconds))}
                    </b>
                    <progress
                      aria-label={comfortWords[4]}
                      value={Math.max(0, seconds - recovery.start)}
                      max={recovery.end - recovery.start}
                    />
                  </>
                ) : (
                  <>
                    <b>{comfortWords[faster ? 1 : 0]}</b>
                    {usual && (
                      <small>
                        {comfortWords[5]} · {usual} {ui("Steps/min")}
                      </small>
                    )}
                    <div className={comfortStyle.choices}>
                      <button
                        type="button"
                        onClick={() => holdUntil(seconds + 90)}
                      >
                        {comfortWords[2]}
                      </button>
                      <button
                        type="button"
                        data-recover-interval=""
                        onClick={() => {
                          setRecoveries((old) =>
                            easyWindow(part.total, seconds, old),
                          );
                          holdUntil(seconds + 90);
                        }}
                      >
                        {comfortWords[3]}{" "}
                        <span>{clock(Math.min(60, part.left))}</span>
                      </button>
                    </div>
                  </>
                )}
              </section>
            )}
          {paused && resting && (
            <EncourageRest
              lang={lang}
              stories={stories}
              voice={voice}
              preview={preview}
              available={!playing && !drafting}
              canEase={part.index < 2}
              easy={gentle}
              selectEasy={selectEasy}
            />
          )}
          {paused && resting && proposal && (
            <div
              ref={review}
              className="woRest"
              data-mixed-review=""
              role="status"
            >
              <small lang={lang} dir="auto">
                “{proposal.text}”
              </small>
              {!proposal.saved && !preview && (
                <small>
                  {
                    (
                      goalLabels[lang as keyof typeof goalLabels] ||
                      goalLabels.en
                    ).voice
                  }{" "}
                  · {proposal.goal}?
                </small>
              )}
              <b>{goalSpeech(appLanguage, proposal.goal)}</b>
              {preview ? (
                <small>
                  {ui("Simulated workout. Your daily steps are unchanged.")}
                </small>
              ) : proposal.saved ? (
                <p>
                  {saveError ? (
                    ui("Couldn’t save. Check the date and browser storage.")
                  ) : (
                    <>
                      <CircleCheck size={18} /> {ui("Goal")} · {proposal.goal}
                    </>
                  )}
                </p>
              ) : (
                saveGoal && (
                  <div className="woRestChoices">
                    <button
                      type="button"
                      className="woRestEasy"
                      data-goal-accept=""
                      onClick={() => {
                        if (!preview && !walk.demo) {
                          saveGoal(proposal.goal);
                          propose({ ...proposal, saved: true });
                        }
                      }}
                    >
                      {outside.save}
                    </button>
                    <button
                      className="woRestPlay"
                      onClick={() => propose(null)}
                    >
                      {ui("Cancel")}
                    </button>
                  </div>
                )
              )}
            </div>
          )}
          {paused && !preview && walk.notice && (
            <div role="alert" data-motion-help="" className="woRest">
              <b>{ui(walk.notice)}</b>
              {!walk.notice.startsWith("Progress updated in another tab") && (
                <p>{outside.motion}</p>
              )}
            </div>
          )}
          {!summary && (
            <FamilyWorkout
              previewGoal={preview ? sessionGoal : null}
              family={family}
              today={walk.today}
              steps={stats.steps}
              preview={preview}
              minutes={minutes}
              running={running}
              playing={playing}
              onPlaying={notePlaying}
              onDraft={setDrafting}
            />
          )}
          {running &&
            !part.done &&
            !playing &&
            (talk ? (
              <WalkTalk
                stories={stories}
                preview={preview}
                lang={lang}
                remaining={part.total - part.elapsed}
                voice={voice}
                close={() => chat(false)}
                live={liveVoice}
                onPause={restNow}
                onSlow={selectEasy}
              />
            ) : (
              <div className="woCoachRow" lang={lang}>
                <button className="woTired" onClick={() => restNow()}>
                  <Leaf size={18} />
                  {restWords(lang).tired.split("|")[0]}
                </button>
                <button
                  className="wtLaunch"
                  onClick={() => {
                    stop();
                    chat(true);
                  }}
                >
                  <AudioLines size={19} /> {words.title}
                </button>
              </div>
            ))}
          {!talk &&
            !playing &&
            hint &&
            !(paused && !preview && walk.notice) && (
              <div className="woCue" role="status">
                <p lang={alert ? appLanguage : lang}>{ui(hint)}</p>
                {!alert && (
                  <small>
                    {guides[lang].native} ·{" "}
                    {voice ? ui(source) || ui("Voice on") : ui("Captions")}
                  </small>
                )}
              </div>
            )}
          {summary ? (
            <div className="woActions">
              <p>
                {preview
                  ? ui("Simulated workout. Your daily steps are unchanged.")
                  : walk.storageError
                    ? ui("Step totals could not be saved on this device.")
                    : ui("Your workout steps count towards today’s goal.")}
              </p>
              {!preview && stats.steps > 0 && !restDay && (
                <section className={comfortStyle.box} lang={lang}>
                  <b>
                    {
                      comfortWords[
                        recoveries.length ||
                        gentle ||
                        faster ||
                        resting ||
                        !part.done
                          ? 6
                          : 7
                      ]
                    }
                  </b>
                  {usual && (
                    <small>
                      {comfortWords[5]} · {usual} {ui("Steps/min")}
                    </small>
                  )}
                </section>
              )}
              {!preview && (
                <AfterNote
                  language={finishLang}
                  days={walk.days}
                  today={walk.today}
                  goal={dailyGoal}
                  rest={restDay}
                />
              )}
              {!preview && walk.day.steps > 0 && (
                <Recap
                  key={[
                    walk.today,
                    lang,
                    walk.day.steps,
                    dailyGoal,
                    after,
                  ].join(":")}
                  stats={{
                    after: after ?? undefined,
                    language:
                      lang as keyof typeof import("../lib/pace-copy.json"),
                    steps: walk.day.steps,
                    metres: movement(walk.days[walk.today], cm).metres,
                    goal: dailyGoal,
                    together: !!family.partner?.steps?.[6],
                    next: null,
                  }}
                />
              )}
              {!preview && (
                <button
                  className="fwPartner"
                  onClick={() => {
                    close();
                    if (family.partner) openTomorrow();
                    else location.hash = "future";
                  }}
                >
                  <HeartHandshake size={20} />
                  <span>
                    {family.partner
                      ? tomorrowCopy(appLanguage).title
                      : futureLabels[finishLang].title}
                  </span>
                  <ChevronRight size={17} />
                </button>
              )}
              <button
                className="fwPartner"
                onClick={() => {
                  close();
                  location.hash = preview ? "family-week-demo" : "family-week";
                }}
              >
                <HeartHandshake size={20} />
                <span>{familyWeekTitle(appLanguage)}</span>
                <ChevronRight size={17} />
              </button>
              {agent &&
                (!rehearse ? (
                  <button
                    className="wtLaunch"
                    onClick={() => {
                      stop();
                      reflect(true);
                    }}
                  >
                    <AudioLines size={19} /> {ui("Talk to Mira")}
                  </button>
                ) : (
                  <div className="wtMira">
                    <Mira
                      record={(topic) => {
                        close();
                        record(lang, topic);
                      }}
                    />
                  </div>
                ))}
              <button className="woGo" onClick={close}>
                {ui("Done")}
              </button>
              <button
                className="woAlt"
                onClick={() => {
                  stop();
                  reflect(false);
                  setScreen("setup");
                }}
              >
                <RotateCcw size={16} />
                {ui("Choose a workout")}
              </button>
              {voice && !!proof.length && <Proof items={proof} />}
            </div>
          ) : (
            <div className="woActions fwSticky">
              <div className="woRow">
                <button
                  className="woGo"
                  disabled={drafting}
                  onClick={paused ? () => begin(preview) : pause}
                >
                  {paused ? (
                    <>
                      <Play size={17} fill="currentColor" />
                      {ui("Resume")}
                    </>
                  ) : (
                    <>
                      <Pause size={17} fill="currentColor" />
                      {ui("Pause")}
                    </>
                  )}
                </button>
                <button className="woEnd" disabled={drafting} onClick={finish}>
                  <Square size={14} fill="currentColor" />
                  {ui("Finish")}
                </button>
              </div>
              {paused && !preview && walk.notice ? (
                <button
                  className="woAlt"
                  onClick={() => {
                    stop();
                    reflect(false);
                    setScreen("setup");
                  }}
                >
                  {ui("Back to workouts")}
                </button>
              ) : (
                <small>
                  {preview
                    ? ui("Simulated steps never count.")
                    : paused
                      ? ui("Paused")
                      : still
                        ? ui("Waiting for a walking rhythm")
                        : ui("Keep this screen visible as you walk")}
                </small>
              )}
            </div>
          )}
        </>
      )}
    </dialog>
  );
}
