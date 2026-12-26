"use client";
import { useCopy } from "./ui";

import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  AudioLines,
  ChartNoAxesColumn,
  Footprints,
  Heart,
  LockKeyhole,
  MailOpen,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { Blossom } from "./garden-art";
import { guides } from "../lib/guides";
import {
  duration,
  minuteAt,
  minuteAudio,
  questionTime,
  scenes,
} from "../lib/minute.mjs";
import { exampleReport } from "../lib/resolution.mjs";
import { clock, durations, phases, workoutCue } from "../lib/workout.mjs";
import { clamp, questions, remainingClips } from "../lib/tour.mjs";
import originals from "../lib/amma.json";
import letter from "../lib/sample-letter.json";
import peaks from "../lib/peaks.json";
import "./minute.css";

const copy = {
  title: "Walk with Amma in 60 seconds",
  brand: "Walk with Amma",
  disclosure: "Simulated steps · Fictional voices · Nothing saved",
  close: "Close walkthrough",
  chapters: "Choose a chapter",
  play: "Resume walkthrough",
  pause: "Pause walkthrough",
  replay: "Replay walkthrough",
  position: "Walkthrough position",
  mute: "Mute walkthrough",
  unmute: "Enable sound",
  captions: "Captions only",
  speaker: "Tap for sound",
  language: "Coach language",
  length: "Workout length",
  min: "min",
  warm: "Warm-up",
  brisk: "Brisk walk",
  cool: "Cool-down",
  you: "You",
  amma: "Amma",
  family:
    "Walk 500 steps each, even hours apart. Your family recording opens when both walks are done.",
  unlocked: "Story unlocked",
  locked: "Waiting for Amma",
  listen: "Hear the story",
  voice: "Original Tamil",
  q1: "Where did she walk as a child?",
  q2: "And what did she pick on the way?",
  a1: "When I was little, I walked to the riverbank with Grandma every day.",
  a2: "We picked jasmine on the way.",
  first: "First question",
  follow: "Follow-up",
  current: "This week",
  prior: "Last week",
  days: "Active days",
  steps: "Steps",
  change: "Extra steps",
  letter: "Amma’s Sunday Letter",
  invitation:
    "Two memories go into Sarvam Cowork. The letter brings a question for the next 500 steps.",
  notice:
    "What do you remember about the jasmine Grandma picked on the way to the riverbank?",
  open: "Read the letter",
  walk: "Try a workout",
};

type Action = () => void;
type Props = {
  close: Action;
  language: string;
  onWorkout: Action;
  onSunday: Action;
};
type AudioState = "on" | "off" | "blocked" | "missing";
type Moment = ReturnType<typeof minuteAt>;
const icons = [Footprints, Heart, AudioLines, ChartNoAxesColumn, MailOpen];
const report = exampleReport("2026-12-27")!;
const mostSteps = Math.max(report.current.best.steps, report.prior.best.steps);
const transcript = originals[0].words;
const source = minuteAudio(transcript, 0);
const numerals = (n: number) => n.toLocaleString("en-IN");

// One clock drives the counters, chart, word highlights and Web Audio schedule.
// A seek or pause cancels even future sound sources, including the second answer.
function useMinute(voice: string) {
  const [time, setTime] = useState(0);
  const [run, setRun] = useState({ playing: true, from: 0 });
  const [sound, setSound] = useState<AudioState>("on");
  const position = useRef(0);
  const ctx = useRef<AudioContext | null>(null);
  const [decoded, setDecoded] = useState<Record<string, AudioBuffer>>({});
  const playing = run.playing && time < duration;
  const warm = decoded["/minute/" + voice + ".wav"];
  const [expired, setExpired] = useState(false);
  // Cold loads can take longer than the cue itself. Hold the *whole*
  // timeline until the first buffer is ready, then play all 60 seconds.
  // Muting or seeking always lets the viewer skip the wait.
  const waiting =
    playing &&
    run.from === 0 &&
    time === 0 &&
    sound === "on" &&
    !warm &&
    !expired;
  useEffect(() => {
    if (!waiting) return;
    const deadline = window.setTimeout(() => setExpired(true), 4500);
    return () => window.clearTimeout(deadline);
  }, [waiting, voice]);
  function go(seconds: number, play = true) {
    const at = clamp(seconds, 0, duration);
    setExpired(false);
    position.current = at;
    setTime(at);
    setRun({ playing: play && at < duration, from: at });
  }
  function toggleSound() {
    if (sound === "on") {
      setSound("off");
      return;
    }
    if (!ctx.current) return;
    void ctx.current
      .resume()
      .then(() => setSound("on"))
      .catch(() => setSound("blocked"));
    // If autoplay was blocked, replay the cue from the start on this gesture.
    if (sound === "blocked" && time < scenes[1].at) go(0, playing);
  }
  useEffect(() => {
    function hide() {
      if (document.hidden) go(position.current, false);
    }
    document.addEventListener("visibilitychange", hide);
    return () => document.removeEventListener("visibilitychange", hide);
  }, []);
  useEffect(() => {
    if (!playing || waiting) return;
    const start = performance.now() - run.from * 1000;
    let tick = 0;
    const frame = () => {
      const elapsed = Math.min(duration, (performance.now() - start) / 1000);
      if (elapsed - position.current >= 0.075 || elapsed === duration) {
        position.current = elapsed;
        setTime(elapsed);
      }
      if (elapsed < duration) tick = requestAnimationFrame(frame);
    };
    tick = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(tick);
  }, [playing, run, waiting]);

  useEffect(() => {
    let audio: AudioContext;
    try {
      audio = new AudioContext();
    } catch {
      setSound("missing");
      return;
    }
    ctx.current = audio;
    const changed = () => {
      setSound((v) =>
        v === "missing" || v === "off"
          ? v
          : audio.state === "running"
            ? "on"
            : "blocked",
      );
    };
    audio.onstatechange = changed;
    changed();
    void audio.resume().catch(changed);
    return () => {
      ctx.current = null;
      audio.onstatechange = null;
      void audio.close();
    };
  }, []);

  useEffect(() => {
    const audio = ctx.current;
    if (!audio) return;
    const controller = new AbortController();
    const files = {
      warm: "/minute/" + voice + ".wav",
      original: "/amma0.wav",
      q1: "/tour-q1.wav",
      q2: "/tour-q2.wav",
    };
    // Load each clip independently. An unavailable clip leaves the subtitles.
    for (const [id, url] of Object.entries(files)) {
      if (decoded[url]) continue;
      void fetch(url, {
        signal: controller.signal,
        priority: id === "warm" ? "high" : "auto",
      })
        .then((r) => {
          if (!r.ok) throw Error("Missing audio");
          return r.arrayBuffer();
        })
        .then((bytes) => audio.decodeAudioData(bytes))
        .then((buffer) => {
          if (!controller.signal.aborted)
            setDecoded((old) => ({ ...old, [url]: buffer }));
        })
        .catch(() => {
          if (!controller.signal.aborted) setSound("missing");
        });
    }
    return () => controller.abort();
    // Reuse already-decoded audio when switching a workout language.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [voice]);

  const original = decoded["/amma0.wav"];
  const q1 = decoded["/tour-q1.wav"];
  const q2 = decoded["/tour-q2.wav"];
  useEffect(() => {
    const audio = ctx.current;
    if (!audio || !playing || sound !== "on" || !warm) return;
    // A late arrival after the deadline must not speak half a sentence.
    if (run.from === 0 && (expired || position.current > 0.18)) return;
    const cue = remainingClips(
      minuteAudio(transcript, warm.duration),
      position.current,
    ).find((clip) => clip.file === "warm");
    if (!cue) return;
    const src = audio.createBufferSource();
    src.buffer = warm;
    src.connect(audio.destination);
    src.start(audio.currentTime + cue.delay, cue.offset, cue.duration);
    return () => {
      src.stop();
      src.disconnect();
    };
  }, [run, playing, sound, warm, expired]);
  useEffect(() => {
    const audio = ctx.current;
    if (!audio || !playing || waiting || sound !== "on") return;
    const files: Record<string, AudioBuffer> = { original, q1, q2 };
    const sources: AudioBufferSourceNode[] = [];
    const now = audio.currentTime;
    for (const cue of remainingClips(source, position.current)) {
      if (!files[cue.file]) continue;
      const src = audio.createBufferSource();
      src.buffer = files[cue.file];
      src.connect(audio.destination);
      src.start(now + cue.delay, cue.offset, cue.duration);
      sources.push(src);
    }
    return () => {
      for (const src of sources) {
        src.stop();
        src.disconnect();
      }
    };
  }, [run, playing, waiting, sound, original, q1, q2]);

  return { time, playing, go, sound, toggleSound, waiting };
}

function Dial({ moment }: { moment: Moment }) {
  const ui = useCopy();

  const { part, own } = moment;
  return (
    <div className="mnDial">
      <svg aria-hidden="true" viewBox="0 0 140 140" fill="none" strokeWidth="5">
        <circle cx="70" cy="70" r="64" stroke="#fffbe435" />
        <circle
          cx="70"
          cy="70"
          r="64"
          stroke="#ffc378"
          strokeLinecap="round"
          pathLength="100"
          strokeDasharray="100"
          strokeDashoffset={100 - (100 * part.elapsed) / part.total}
          transform="rotate(-90 70 70)"
        />
        {[0.2, 0.8].map((amount) => (
          <circle
            key={amount}
            cx="70"
            cy="6"
            r="3"
            fill="#fff8d8"
            transform={`rotate(${amount * 360} 70 70)`}
          />
        ))}
      </svg>
      <Footprints size={19} />
      <b>{clock(part.total - part.elapsed)}</b>
      <span>
        {numerals(own)} <span>{ui(copy.steps)}</span>
      </span>
    </div>
  );
}

function Relay({ moment }: { moment: Moment }) {
  const ui = useCopy();

  return (
    <div className="mnRelay">
      <div>
        <span>{ui(copy.you)}</span>
        <b>{numerals(moment.own)}</b>
      </div>
      <div className="mnPath" aria-hidden="true">
        <i style={{ width: "50%" }} />
        <i style={{ width: moment.other / 10 + "%" }} />
        <span>
          {moment.unlocked ? <Heart fill="currentColor" /> : <LockKeyhole />}
        </span>
      </div>
      <div>
        <span>{ui(copy.amma)}</span>
        <b>{numerals(moment.other)}</b>
      </div>
    </div>
  );
}

function Recording({ moment }: { moment: Moment }) {
  const ui = useCopy();

  const clip = source[2 + moment.question * 2];
  const end = clip.offset + clip.duration;
  const point = clip.offset + clamp(moment.seconds - clip.at, 0, clip.duration);
  return (
    <div className="mnRecording">
      <div className="mnWave" aria-hidden="true">
        {peaks.amma0.map((height, i, samples) => {
          const second = ((i + 0.5) * 9.9) / samples.length;
          return (
            <i
              key={i}
              style={{
                height: height + "px",
                background:
                  second < clip.offset || second >= end
                    ? "#d4ebdd64"
                    : second < point
                      ? "#ffc16c"
                      : "#fffce8",
              }}
            />
          );
        })}
      </div>
      <div className="mnSource">
        <b>{ui(copy.voice)}</b>
        <span translate="no">
          {clip.offset.toFixed(2)} – {end.toFixed(2)} s
        </span>
      </div>
    </div>
  );
}

function Words({ moment, voice }: { moment: Moment; voice: string }) {
  const ui = useCopy();

  const clip = source[2 + moment.question * 2];
  const point = moment.seconds - clip.at + clip.offset;
  const bounds = questions[moment.question];
  const active = transcript.slice(bounds.first, bounds.last + 1);
  return (
    <>
      <p className="mnQuestion">
        {moment.question ? ui(copy.q2) : ui(copy.q1)}
      </p>
      <p className="mnTamil" lang="ta" translate="no">
        {active.map((word, i) => (
          <span
            key={word.start}
            data-spoken={point >= word.start && point < word.end}
          >
            {word.text}
            {i === active.length - 1 ? "" : " "}
          </span>
        ))}
      </p>
      {voice !== "ta" && (
        <p className="mnGloss">{moment.question ? ui(copy.a2) : ui(copy.a1)}</p>
      )}
    </>
  );
}

function Chart({ current }: { current: boolean }) {
  const ui = useCopy();

  const week = current ? report.current : report.prior;
  return (
    <div className="mnGraph">
      <div className="mnTotal">
        <span>
          <b>{numerals(week.total)}</b>
          <span>{ui(copy.steps)}</span>
        </span>
        <span>
          <b>{week.active}</b>
          <span>{ui(copy.days)}</span>
        </span>
      </div>
      <div className="mnColumns" aria-hidden="true">
        {week.entries.map((day) => (
          <div key={day.date}>
            <i
              style={{
                height: (day.steps ? (day.steps / mostSteps) * 100 : 3) + "%",
              }}
            />
            <span>{day.steps || "–"}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Minute({
  close,
  language,
  onWorkout,
  onSunday,
}: Props) {
  const ui = useCopy();

  const ref = useRef<HTMLDialogElement>(null);
  const initial = language.split("-")[0];
  const [voice, chooseVoice] = useState(
    Object.hasOwn(guides, initial) ? initial : "en",
  );
  useEffect(() => {
    if (Object.hasOwn(guides, initial)) chooseVoice(initial);
  }, [initial]);
  const [minutes, chooseMinutes] = useState(5);
  const [current, chooseCurrent] = useState(true);
  const { time, playing, go, sound, toggleSound, waiting } = useMinute(voice);
  const moment = minuteAt(time, minutes);
  const { scene, part, complete } = moment;
  const sceneTitle = scenes[scene];
  const phase = phases[part.index];
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  function finish(action: Action) {
    go(time, false);
    ref.current?.close();
    action();
  }

  return (
    <dialog
      ref={ref}
      className="minuteWalk"
      aria-label={ui(copy.title)}
      onCancel={(e) => {
        e.preventDefault();
        finish(close);
      }}
    >
      <div className="mnTop">
        <span className="mnBrand">
          <Blossom />
          {ui(copy.brand)}
        </span>
        <button
          className="mnSound"
          aria-label={
            sound === "on"
              ? ui(copy.mute)
              : sound === "missing"
                ? ui(copy.captions)
                : ui(copy.unmute)
          }
          disabled={sound === "missing"}
          onClick={toggleSound}
        >
          {sound === "blocked" && <span>{ui(copy.speaker)}</span>}
          {sound === "missing" && <span>{ui(copy.captions)}</span>}
          {sound === "on" ? <Volume2 /> : <VolumeX />}
        </button>
        <button aria-label={ui(copy.close)} onClick={() => finish(close)}>
          <X />
        </button>
      </div>

      <div className="mnBody" key={scene}>
        <div className={"mnArt mnArt" + scene}>
          {scene === 0 && <Dial moment={moment} />}
          {scene === 1 && <Relay moment={moment} />}
          {scene === 2 && <Recording moment={moment} />}
          {scene === 3 && <Chart current={current} />}
          {scene === 4 && (
            <div className="mnPaper">
              <Blossom />
              <b>{ui(copy.letter)}</b>
              <p>{ui(letter.question)}</p>
            </div>
          )}
        </div>
        <div className="mnDetail">
          <div className="mnKicker">
            <span>0{scene + 1} / 05</span>
            <i />
            <span>{ui(sceneTitle.name)}</span>
          </div>
          <h2 aria-live="polite">{ui(sceneTitle.title)}</h2>
          {scene === 0 && (
            <>
              <div className="mnVoiceLine">
                <span>
                  <AudioLines size={18} />
                  Bulbul
                </span>
                <select
                  aria-label={ui(copy.language)}
                  value={voice}
                  onChange={(e) => {
                    chooseVoice(e.target.value);
                    go(0, playing);
                  }}
                >
                  {Object.entries(guides).map(([key, guide]) => (
                    <option key={key} value={key} lang={key} translate="no">
                      {guide.native}
                    </option>
                  ))}
                </select>
              </div>
              <div className="mnCue" aria-busy={waiting}>
                <b>{ui([copy.warm, copy.brisk, copy.cool][part.index])}</b>
                <p lang={voice} translate="no">
                  {workoutCue(voice, phase.key)}
                </p>
              </div>
              <div
                role="group"
                aria-label={ui(copy.length)}
                className="mnOptions"
              >
                {durations.map((m) => (
                  <button
                    key={m}
                    aria-pressed={minutes === m}
                    onClick={() => chooseMinutes(m)}
                  >
                    {m} <span>{ui(copy.min)}</span>
                  </button>
                ))}
              </div>
            </>
          )}
          {scene === 1 && (
            <>
              <p>{ui(copy.family)}</p>
              <div className="mnLock" role="status">
                {moment.unlocked ? (
                  <>
                    <Heart size={18} fill="currentColor" />
                    {ui(copy.unlocked)}
                  </>
                ) : (
                  <>
                    <LockKeyhole size={17} />
                    {ui(copy.locked)}
                  </>
                )}
              </div>
              <button
                className="mnPrimary"
                disabled={!moment.unlocked}
                onClick={() => go(scenes[2].at)}
              >
                {ui(copy.listen)}
                <ArrowRight size={17} />
              </button>
            </>
          )}
          {scene === 2 && (
            <>
              <Words moment={moment} voice={initial} />
              <div className="mnOptions">
                {[copy.first, copy.follow].map((label, i) => (
                  <button
                    key={label}
                    aria-pressed={moment.question === i}
                    onClick={() => go(questionTime[i] - 0.1)}
                  >
                    <Play size={13} fill="currentColor" />
                    {ui(label)}
                  </button>
                ))}
              </div>
            </>
          )}
          {scene === 3 && (
            <>
              <div className="mnGain">
                +{numerals(report.change ?? 0)} <span>{ui(copy.change)}</span>
              </div>
              <div className="mnComparison">
                {[report.prior, report.current].map((period, i) => (
                  <div key={i}>
                    <span>{i ? ui(copy.current) : ui(copy.prior)}</span>
                    <b>
                      {period.active} <span>{ui(copy.days)}</span>
                    </b>
                  </div>
                ))}
              </div>
              <div className="mnOptions">
                <button
                  aria-pressed={!current}
                  onClick={() => chooseCurrent(false)}
                >
                  {ui(copy.prior)}
                </button>
                <button
                  aria-pressed={current}
                  onClick={() => chooseCurrent(true)}
                >
                  {ui(copy.current)}
                </button>
              </div>
            </>
          )}
          {scene === 4 && (
            <>
              <p>{ui(copy.invitation)}</p>
              <div className="mnActions">
                <button className="mnPrimary" onClick={() => finish(onWorkout)}>
                  {ui(copy.walk)}
                  <ArrowRight size={16} />
                </button>
                <button onClick={() => finish(onSunday)}>
                  <MailOpen size={17} />
                  {ui(copy.open)}
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="mnBottom">
        <div className="mnChapters" role="group" aria-label={ui(copy.chapters)}>
          {scenes.map(({ at, name }, i) => {
            const Icon = icons[i];
            return (
              <button
                key={at}
                aria-label={ui(name)}
                aria-current={scene === i ? "step" : undefined}
                onClick={() => go(at, complete || playing)}
              >
                <Icon size={17} />
                <span>{ui(name)}</span>
              </button>
            );
          })}
        </div>
        <div className="mnControls">
          <button
            className="mnToggle"
            aria-label={
              complete
                ? ui(copy.replay)
                : playing
                  ? ui(copy.pause)
                  : ui(copy.play)
            }
            onClick={() => go(complete ? 0 : time, !playing)}
          >
            {complete ? (
              <RotateCcw />
            ) : playing ? (
              <Pause fill="currentColor" />
            ) : (
              <Play fill="currentColor" />
            )}
          </button>
          <div className="mnRail">
            {scenes.map(({ at }, i) => {
              const length = (scenes[i + 1]?.at ?? duration) - at;
              return (
                <div key={i} style={{ flex: length }}>
                  <i
                    style={{ width: clamp((time - at) / length) * 100 + "%" }}
                  />
                </div>
              );
            })}
            <input
              type="range"
              min="0"
              max={duration}
              step="0.1"
              value={time}
              aria-label={ui(copy.position)}
              aria-valuetext={
                clock(Math.floor(time)) + " · " + ui(sceneTitle.name)
              }
              onChange={(e) => go(+e.target.value, playing)}
            />
          </div>
          <span translate="no">{clock(Math.floor(time))} / 01:00</span>
        </div>
        <div className="mnDisclosure">{ui(copy.disclosure)}</div>
      </div>
    </dialog>
  );
}
