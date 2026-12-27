"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  HeartHandshake,
  AudioLines,
  Check,
  CirclePlay,
  Footprints,
  Heart,
  LockKeyhole,
  Play,
  RotateCcw,
  Smartphone,
  Square,
  X,
} from "lucide-react";
import { storyFor } from "../lib/family-stories";
import { createTwenty, demoTick, goal, halfway } from "../lib/first-twenty.mjs";
import { welcomeCopy } from "../lib/welcome-copy";
import labels from "../lib/first-twenty.json";
import { HomeLandscape } from "./home-landscape";
import { useCopy } from "./ui";
import s from "./first-twenty.module.css";

const text = (code: string) =>
  Object.hasOwn(labels, code) ? labels[code as keyof typeof labels] : labels.en;

export const firstTwentyTitle = (language: string) => text(language).title;

const errors = {
  phone: "Open this page on a phone with motion sensors using HTTPS.",
  denied:
    "Motion access is off. Allow it in your browser settings, then try again.",
  signal: "No motion readings. Check motion access or try another phone.",
  timeout: "The check timed out. Start again when you have time to walk.",
  hidden:
    "The check stopped when you left this page. Keep it open and try again.",
};
type Motion = typeof DeviceMotionEvent & {
  requestPermission?: () => Promise<string>;
};
type Run = "demo" | "sensor";
type Props = {
  language: string;
  onClose: () => void;
  onContinue: () => void;
  onFamily: () => void;
  paired?: boolean;
};

// Audio is prepared from a tap, before waiting for motion permission. Decode
// the selected local sample once. A normal play button remains available even
// when iOS suspends the audio context or blocks automatic playback.
function prepareVoice(src: string, signal: AbortSignal) {
  try {
    const ctx = new AudioContext();
    signal.addEventListener(
      "abort",
      () => {
        void ctx.close().catch(() => {});
      },
      { once: true },
    );
    void ctx.resume().catch(() => {});
    const decoded = fetch(src, { signal })
      .then((response) => response.arrayBuffer())
      .then((data) => ctx.decodeAudioData(data))
      .catch(() => null);
    return async () => {
      const buffer = await decoded;
      if (!buffer || signal.aborted || ctx.state !== "running") return null;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.start();
      return source;
    };
  } catch {
    return null;
  }
}

export default function FirstTwenty({
  language,
  onClose,
  onContinue,
  onFamily,
  paired,
}: Props) {
  const copy = useCopy();
  const words = text(language);
  const next = welcomeCopy(language);
  const story = storyFor(language) ?? storyFor("en")!;
  const title = useId();
  const modal = useRef<HTMLDialogElement>(null);
  const track = useRef<AbortController | null>(null);
  const voice = useRef<AbortController | null>(null);
  const player = useRef<HTMLAudioElement>(null);
  const [mode, setMode] = useState<Run | "intro" | "unavailable">("intro");
  const [ready, setReady] = useState(false);
  const [issue, setIssue] = useState<keyof typeof errors | null>(null);
  const [steps, setSteps] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);

  const complete = steps === goal;
  const open = steps >= halfway;
  const choosing = mode === "intro" || mode === "unavailable";

  function stopSound() {
    voice.current?.abort();
    voice.current = null;
    player.current?.pause();
    setPlaying(false);
  }
  function stopRun() {
    track.current?.abort();
    track.current = null;
    stopSound();
  }
  function reset(reason: keyof typeof errors | null = null) {
    stopRun();
    setIssue(reason);
    setReady(false);
    setFailed(false);
    setSteps(0);
    setMode(reason ? "unavailable" : "intro");
  }
  function exit(next: () => void) {
    stopRun();
    modal.current?.close();
    next();
  }

  useEffect(() => {
    const dialog = modal.current!;
    const el = player.current!;
    dialog.showModal();
    dialog.focus({ preventScroll: true });
    const interrupt = () => {
      if (track.current) reset("hidden");
      else stopSound();
    };
    const visibility = () => {
      if (document.hidden) interrupt();
    };
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("pagehide", interrupt);
    return () => {
      window.removeEventListener("pagehide", interrupt);
      document.removeEventListener("visibilitychange", visibility);
      track.current?.abort();
      voice.current?.abort();
      el.pause();
      dialog.close();
    };
  }, []);

  function toggle() {
    stopSound();
    if (playing) return;
    const audio = player.current!;
    audio.currentTime = 0;
    setFailed(false);
    void audio.play().catch((e) => {
      if (e.name !== "AbortError") setFailed(true);
    });
  }

  async function start(kind: Run) {
    reset();
    setMode(kind);
    const session = new AbortController();
    const playback = new AbortController();
    track.current = session;
    voice.current = playback;
    const { signal } = session;
    const play = prepareVoice(story.audio, playback.signal);
    if (kind === "sensor") {
      const sensor = window.DeviceMotionEvent as Motion;
      if (!window.isSecureContext || !sensor) return reset("phone");
      try {
        const permission = sensor.requestPermission
          ? await sensor.requestPermission()
          : "granted";
        if (signal.aborted) return;
        if (permission !== "granted") return reset("denied");
      } catch {
        if (!signal.aborted) reset("denied");
        return;
      }
    }
    if (document.hidden) return reset("hidden");
    const advance = createTwenty(kind, performance.now());
    const tick = (event?: DeviceMotionEvent) => {
      if (signal.aborted || document.hidden) return;
      const change = advance(performance.now(), event);
      if (!change) return;
      if (change.issue === "signal" || change.issue === "timeout")
        return reset(change.issue);
      setSteps(change.steps);
      setReady(true);
      if (change.unlock && play) {
        void play()
          .then((source) => {
            if (!source || playback.signal.aborted) return;
            setPlaying(true);
            source.onended = () => {
              if (!playback.signal.aborted) setPlaying(false);
            };
          })
          .catch(() => {
            /* Transcript and manual replay stay available. */
          });
      }
      if (change.steps === goal) {
        session.abort();
        track.current = null;
      }
    };
    if (kind === "sensor") {
      window.addEventListener("devicemotion", tick, { signal });
      void navigator.wakeLock
        ?.request("screen")
        .then((lock) => {
          const release = () => {
            void lock.release().catch(() => {});
          };
          if (signal.aborted) release();
          else signal.addEventListener("abort", release, { once: true });
        })
        .catch(() => {});
    }
    const id = window.setInterval(
      () => tick(),
      kind === "demo" ? demoTick : 400,
    );
    signal.addEventListener("abort", () => window.clearInterval(id), {
      once: true,
    });
  }

  return (
    <dialog
      ref={modal}
      lang={language}
      className={s.panel}
      data-first-twenty=""
      aria-labelledby={title}
      data-mode={mode}
      data-steps={steps}
      data-ready={ready}
      data-unlocked={open}
      data-complete={complete}
      data-playing={playing}
      onCancel={(event) => {
        event.preventDefault();
        exit(onClose);
      }}
    >
      <div className={s.scene}>
        <div className={s.art}>
          <HomeLandscape language={language} />
        </div>
        <span className={s.tag}>
          {mode === "demo" ? (
            <CirclePlay size={16} />
          ) : (
            <AudioLines size={16} />
          )}
          {mode === "demo" ? words.simulated : copy("Fictional voice")}
        </span>
        <button
          className={s.close}
          aria-label={copy("Close")}
          data-twenty="close"
          onClick={() => exit(onClose)}
        >
          <X size={20} />
        </button>
        <div className={s.progress}>
          <div className={s.count}>
            <Footprints size={19} aria-hidden="true" />
            <strong>{steps}</strong>
            <span>
              / {goal} {copy("steps")}
            </span>
          </div>
          <div
            className={s.path}
            role="progressbar"
            aria-label={copy("steps")}
            aria-valuenow={steps}
            aria-valuemin={0}
            aria-valuemax={goal}
          >
            {Array.from({ length: goal }, (_, i) => (
              <i key={i} data-active={i < steps} />
            ))}
            <b data-open={open}>
              {open ? (
                <Heart size={16} fill="currentColor" />
              ) : (
                <LockKeyhole size={15} />
              )}
            </b>
          </div>
        </div>
      </div>
      <div className={s.body}>
        <h2 id={title} aria-live="polite">
          {complete ? next.question : open ? words.unlocked : words.title}
        </h2>
        {issue ? (
          <p role="alert">{copy(errors[issue])}</p>
        ) : (
          !open && (
            <p>
              {mode === "sensor"
                ? copy(
                    ready
                      ? "Keep the screen on. Carry your phone as usual and count 20 steps at your own pace."
                      : "Allow motion if asked. Keep this page open while we check for readings.",
                  )
                : words.intro}
            </p>
          )
        )}
        <audio
          ref={player}
          preload="none"
          src={story.audio}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
        />
        {open && (
          <div className={s.note}>
            <button
              onClick={toggle}
              data-twenty="play"
              aria-pressed={playing}
              aria-label={copy(playing ? "Stop" : "Play") + " · " + story.title}
            >
              <span>
                {playing ? (
                  <Square size={14} fill="currentColor" />
                ) : (
                  <Play size={16} fill="currentColor" />
                )}
              </span>
              <strong>
                {story.mom} · {story.title}
              </strong>
              <AudioLines size={22} />
            </button>
            <p>“{story.words.map((w) => w.text).join(" ")}”</p>
            {failed && (
              <small role="alert">
                {copy("Sample unavailable. Check your connection.")}
              </small>
            )}
          </div>
        )}
        {choosing && (
          <>
            <button
              className={s.primary}
              onClick={() => start("sensor")}
              data-twenty="sensor"
            >
              <Smartphone size={19} />
              {issue ? copy("Try again") : words.sensor}
            </button>
            <button
              className={s.secondary}
              onClick={() => start("demo")}
              data-twenty="demo"
            >
              <CirclePlay size={19} />
              {words.demo}
            </button>
          </>
        )}
        {complete && (
          <>
            <div className={s.rules} data-twenty="rules">
              <div>
                <b>50%</b>
                <span>{next.half}</span>
              </div>
              <div>
                <b>500</b>
                <span>{next.story}</span>
              </div>
            </div>
            <button
              className={s.primary}
              data-twenty="family"
              onClick={() => exit(onFamily)}
            >
              <HeartHandshake size={20} />
              {paired ? next.together : next.invite}
            </button>
            <button
              className={s.secondary}
              data-twenty="continue"
              onClick={() => exit(onContinue)}
            >
              <Footprints size={19} />
              {next.alone}
            </button>
          </>
        )}
        {!choosing && (
          <button
            className={complete ? s.retry : s.secondary}
            data-twenty="again"
            onClick={() => reset()}
          >
            {complete ? <RotateCcw size={17} /> : <Square size={15} />}
            {copy(complete ? "Try again" : "Stop")}
          </button>
        )}
        <small className={s.disclosure}>
          {complete && <Check size={16} />}
          {mode === "demo" && copy("Fictional voice") + " · "}
          {words.practice}
        </small>
      </div>
    </dialog>
  );
}
