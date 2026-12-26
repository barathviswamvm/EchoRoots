"use client";
import { useCopy, useLanguage } from "./ui";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  AudioLines,
  BookOpen,
  ChartNoAxesColumn,
  ChevronLeft,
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
import { useFamilyName } from "./family-name";
import { storyCopy } from "../lib/story-copy";
import { storyFor, queueFor } from "../lib/family-stories";
import exploreCopy from "../lib/minute-copy.json";
import { guides } from "../lib/guides";
import {
  answerBounds,
  duration,
  lastStep,
  minuteAt,
  minuteAudio,
  questionTime,
  scenes,
} from "../lib/minute.mjs";
import { exampleReport } from "../lib/resolution.mjs";
import { clock, durations, phases, workoutCue } from "../lib/workout.mjs";
import { clamp, remainingClips } from "../lib/tour.mjs";
import originals from "../lib/amma.json";
import letter from "../lib/sample-letter.json";
import peaks from "../lib/peaks.json";
import "./minute.css";

const copy = {
  title: "Walk with Amma in 60 seconds",
  disclosure: "Simulated steps · Fictional voices · No steps saved",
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
  family:
    "Walk 500 steps each, even hours apart. Your family recording opens when both walks are done.",
  unlocked: "Story unlocked",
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
  open: "Read the letter",
  walk: "Try a workout",
};

type Action = () => void;
type Props = {
  close: Action;
  language: string;
  onWorkout: (minutes: number, voice: string) => void;
  onSunday: Action;
};
type AudioState = "on" | "off" | "blocked" | "missing";
type Moment = ReturnType<typeof minuteAt>;
type Story = ReturnType<typeof storyFor>;
type Source = ReturnType<typeof minuteAudio>;
type Clip = Source[number];
const chapterDetails = [
  { title: exploreCopy.walkTitle, text: exploreCopy.walkNote },
  { title: exploreCopy.pairTitle, text: exploreCopy.pairNote },
  { title: exploreCopy.voiceTitle, text: exploreCopy.voiceNote },
  { title: exploreCopy.reportTitle, text: exploreCopy.reportNote },
  { title: exploreCopy.letterTitle, text: exploreCopy.letterNote },
];
const icons = [Footprints, Heart, AudioLines, ChartNoAxesColumn, MailOpen];
const report = exampleReport("2026-12-27")!;
const mostSteps = Math.max(report.current.best.steps, report.prior.best.steps);
const transcript = originals[0].words;
const numerals = (n: number) => n.toLocaleString("en-IN");

// One clock drives the counters, chart, word highlights and Web Audio schedule.
// A seek or pause cancels even future sound sources, including the second answer.
function useMinute(voice: string, story: Story, source: Source) {
  const [time, setTime] = useState(0);
  const [run, setRun] = useState({ playing: true, from: 0, until: duration });
  const [sound, setSound] = useState<AudioState>("on");
  const position = useRef(0);
  const ctx = useRef<AudioContext | null>(null);
  const [decoded, setDecoded] = useState<Record<string, AudioBuffer | null>>(
    {},
  );
  const playing = run.playing && time < run.until;
  const paths = useMemo(
    () => ({
      warm: "/minute/" + voice + ".wav",
      original: story?.audio ?? "/amma0.wav",
      q1: story?.ask1 ?? "/tour-q1.wav",
      q2: story?.ask2 ?? "/tour-q2.wav",
    }),
    [voice, story],
  );
  const warm = decoded[paths.warm];
  const partial = Object.values(paths).some((url) => decoded[url] === null);
  const [expired, setExpired] = useState(false);
  // Cold loads can take longer than the cue itself. Hold the *whole*
  // timeline until the first buffer is ready, then play all 60 seconds.
  // Muting or seeking always lets the viewer skip the wait.
  const waiting =
    playing &&
    run.from === 0 &&
    time === 0 &&
    sound === "on" &&
    warm === undefined &&
    !expired;
  useEffect(() => {
    if (!waiting) return;
    const deadline = window.setTimeout(() => setExpired(true), 4500);
    return () => window.clearTimeout(deadline);
  }, [waiting, voice]);
  function go(seconds: number, play = true, until = duration) {
    const at = clamp(seconds, 0, duration);
    setExpired(false);
    position.current = at;
    setTime(at);
    setRun({ playing: play && at < until, from: at, until });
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
      const elapsed = Math.min(run.until, (performance.now() - start) / 1000);
      if (elapsed - position.current >= 0.075 || elapsed === run.until) {
        position.current = elapsed;
        setTime(elapsed);
      }
      if (elapsed < run.until) tick = requestAnimationFrame(frame);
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
    // Load each clip independently. An unavailable clip leaves the subtitles.
    for (const [id, url] of Object.entries(paths)) {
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
          if (!controller.signal.aborted)
            setDecoded((old) => ({ ...old, [url]: null }));
        });
    }
    return () => controller.abort();
    // Reuse already-decoded audio when switching a workout language.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paths]);

  const original = decoded[paths.original];
  const q1 = decoded[paths.q1];
  const q2 = decoded[paths.q2];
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
    const files: Record<string, AudioBuffer | null> = { original, q1, q2 };
    const sources: AudioBufferSourceNode[] = [];
    const now = audio.currentTime;
    for (const cue of remainingClips(
      source.filter((clip) => clip.at < run.until),
      position.current,
    )) {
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
  }, [run, playing, waiting, sound, original, q1, q2, source]);

  return { time, playing, go, sound, toggleSound, waiting, partial };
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

function Intervals({ minutes }: { minutes: number }) {
  const ui = useCopy();
  return (
    <div className="mnIntervals">
      {phases.map(({ key, name, fraction }) => (
        <div key={key}>
          <span>{ui(name)}</span>
          <b>{clock(minutes * 60 * fraction)}</b>
        </div>
      ))}
    </div>
  );
}

function Relay({ moment }: { moment: Moment }) {
  const ui = useCopy();
  const { mom } = useFamilyName();

  return (
    <div className="mnRelay" data-unlocked={moment.unlocked}>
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
        <bdi translate="no">{mom}</bdi>
        <b>{numerals(moment.other)}</b>
      </div>
    </div>
  );
}

type VoiceProps = { moment: Moment; story: Story; clip: Clip };

function Recording({ moment, story, clip }: VoiceProps) {
  const ui = useCopy();
  const samples = story?.peaks ?? peaks.amma0;
  const length = story?.seconds ?? 9.9;
  const end = clip.offset + clip.duration;
  const point = clip.offset + clamp(moment.seconds - clip.at, 0, clip.duration);
  return (
    <div className="mnRecording">
      {story && (
        <b className="mnStoryTitle" lang={story.code} translate="no">
          {story.title}
        </b>
      )}
      <div
        className="mnWave"
        data-dense={samples.length > 90}
        aria-hidden="true"
      >
        {samples.map((height, i) => {
          const second = ((i + 0.5) * length) / samples.length;
          return (
            <i
              key={i}
              style={{
                height: (story ? 3 + clamp(height) * 37 : height) + "px",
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
        <b>{ui(story ? exploreCopy.voiceSource : copy.voice)}</b>
        <span translate="no">
          {clip.offset.toFixed(2)} – {end.toFixed(2)} s
        </span>
      </div>
    </div>
  );
}

function Words({ moment, story, clip }: VoiceProps) {
  const ui = useCopy();
  const words = story?.words ?? transcript;
  const point = moment.seconds - clip.at + clip.offset;
  const bounds = answerBounds(words.length, moment.question, story);
  const active = words.slice(bounds.first, bounds.last + 1);
  return (
    <>
      <p className="mnQuestion" lang={story?.code ?? "en"} translate="no">
        {moment.question ? (story?.q2 ?? copy.q2) : (story?.q1 ?? copy.q1)}
      </p>
      <p className="mnAnswer" lang={story?.code ?? "ta"} translate="no">
        {active.map((word, i) => (
          <span key={i} data-spoken={point >= word.start && point < word.end}>
            {word.text}
            {i === active.length - 1 ? "" : " "}
          </span>
        ))}
      </p>
      {!story && (
        <p className="mnGloss">{moment.question ? ui(copy.a2) : ui(copy.a1)}</p>
      )}
    </>
  );
}

function Chart({
  current,
  exploring,
}: {
  current: boolean;
  exploring: boolean;
}) {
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
        {week.entries.map((day, index) => (
          <div key={day.date} data-current={exploring && index === 6}>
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
  const { brand, mom } = useFamilyName();
  const { change } = useLanguage();
  const ref = useRef<HTMLDialogElement>(null);
  const resume = useRef(false);
  const initial = language.split("-")[0];
  const [voice, chooseVoice] = useState(
    Object.hasOwn(guides, initial) ? initial : "en",
  );
  const [episode, setEpisode] = useState(0);
  const titles = queueFor(voice);
  const story = titles[episode] ?? storyFor(voice);
  const source = useMemo(
    () => minuteAudio(story?.words ?? transcript, 0, story),
    [story],
  );
  useEffect(() => {
    if (Object.hasOwn(guides, initial)) {
      chooseVoice(initial);
      setEpisode(0);
    }
  }, [initial]);
  const [minutes, chooseMinutes] = useState(5);
  const [current, chooseCurrent] = useState(true);
  const [exploring, setExploring] = useState(false);
  const [taken, setTaken] = useState(false);
  const { time, playing, go, sound, toggleSound, waiting, partial } = useMinute(
    voice,
    story,
    source,
  );
  const moment = minuteAt(time, minutes);
  const { scene, part, complete } = moment;
  const clip = source[2 + moment.question * 2];
  const relay = exploring ? lastStep(moment, taken) : moment;
  const sceneTitle = scenes[scene];
  const details = chapterDetails[scene];
  const heading = ui(exploring ? details.title : sceneTitle.title);
  const phase = phases[part.index];
  const trace = [
    "Bulbul · " + guides[voice].native + " · " + minutes + " " + ui(copy.min),
    ui(copy.you) +
      " " +
      numerals(relay.own) +
      " / 500 · " +
      mom +
      " " +
      numerals(relay.other) +
      " / 500",
    "Saaras · " + clip.duration.toFixed(2) + " s · " + (story?.title || ""),
    report.prior.active +
      " → " +
      report.current.active +
      " " +
      ui(copy.days) +
      " · +" +
      numerals(report.change ?? 0),
    "Cowork · 2 × " + ui("Stories") + " → 500 " + ui(copy.steps),
  ];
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
  function toggleExplore() {
    if (exploring) {
      go(time, resume.current);
    } else {
      resume.current = playing;
      go(time, false);
      setTaken(false);
    }
    setExploring(!exploring);
  }
  function seekChapter(index: number) {
    go(scenes[index].at, !exploring && (complete || playing));
    setTaken(false);
  }
  function playAnswer(index: number) {
    const answer = source[2 + index * 2];
    // In Explore, preview just this exchange. No automatic chapter change.
    go(
      questionTime[index] - 0.1,
      true,
      exploring ? answer.at + answer.duration : duration,
    );
  }

  return (
    <dialog
      ref={ref}
      className="minuteWalk"
      aria-label={
        brand === "Walk with Amma"
          ? ui(copy.title)
          : brand + " · 1 " + ui(copy.min)
      }
      onCancel={(e) => {
        e.preventDefault();
        if (exploring) toggleExplore();
        else finish(close);
      }}
    >
      <div className="mnTop">
        <span className="mnBrand">
          <Blossom />
          <bdi translate="no">{brand}</bdi>
        </span>
        <button
          className="mnExplore"
          aria-expanded={exploring}
          aria-controls="minute-chapter"
          title={ui(exploring ? exploreCopy.back : exploreCopy.open)}
          onClick={toggleExplore}
        >
          {exploring ? <ChevronLeft /> : <BookOpen />}
          {ui(exploring ? exploreCopy.back : exploreCopy.details)}
        </button>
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

      <span className="mnLive" role="status">
        {heading}
      </span>
      <div
        className="mnBody"
        key={scene}
        id="minute-chapter"
        data-exploring={exploring}
      >
        <div className={"mnArt mnArt" + scene}>
          {scene === 0 &&
            (exploring ? (
              <Intervals minutes={minutes} />
            ) : (
              <Dial moment={moment} />
            ))}
          {scene === 1 && <Relay moment={relay} />}
          {scene === 2 && (
            <Recording moment={moment} story={story} clip={clip} />
          )}
          {scene === 3 && <Chart current={current} exploring={exploring} />}
          {scene === 4 && (
            <div className="mnPaper">
              <Blossom />
              <b>{ui(story ? exploreCopy.prompt : copy.letter)}</b>
              <p lang={story?.code ?? "en"} translate="no">
                {story?.question ?? letter.question}
              </p>
            </div>
          )}
        </div>
        <div className="mnDetail">
          <div className="mnKicker">
            <span>0{scene + 1} / 05</span>
            <i />
            <span>{ui(sceneTitle.name)}</span>
          </div>
          <h2>{heading}</h2>
          <p className="mnExplanation">{ui(details.text)}</p>
          {exploring && (
            <div className="mnTrace">
              <strong>{storyCopy(initial).detail}</strong>
              <span>{trace[scene]}</span>
            </div>
          )}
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
                    setEpisode(0);
                    change(e.target.value);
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
              {!exploring && (
                <div className="mnCue" aria-busy={waiting}>
                  <b>{ui([copy.warm, copy.brisk, copy.cool][part.index])}</b>
                  <p lang={voice} translate="no">
                    {workoutCue(voice, phase.key)}
                  </p>
                </div>
              )}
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
              {!exploring && <p>{ui(copy.family)}</p>}
              <div className="mnLock" role="status">
                {relay.unlocked ? (
                  <>
                    <Heart size={18} fill="currentColor" />
                    {ui(copy.unlocked)}
                  </>
                ) : (
                  <>
                    <LockKeyhole size={17} />
                    {ui(exploreCopy.waiting)}
                  </>
                )}
              </div>
              {exploring ? (
                <button className="mnPrimary" onClick={() => setTaken(!taken)}>
                  {taken ? <RotateCcw size={16} /> : <Footprints size={16} />}
                  {ui(taken ? exploreCopy.resetStep : exploreCopy.addStep)}
                </button>
              ) : (
                <button
                  className="mnPrimary"
                  disabled={!moment.unlocked}
                  onClick={() => go(scenes[2].at)}
                >
                  {ui(copy.listen)}
                  <ArrowRight size={17} />
                </button>
              )}
            </>
          )}
          {scene === 2 && (
            <>
              {exploring && (
                <select
                  className="mnStoryPick"
                  aria-label={storyCopy(voice).home}
                  value={episode}
                  onChange={(e) => {
                    setEpisode(+e.target.value);
                    go(questionTime[0], false);
                  }}
                >
                  {titles.map((item, i) => (
                    <option value={i} key={item.id}>
                      {item.title}
                    </option>
                  ))}
                </select>
              )}
              <Words moment={moment} story={story} clip={clip} />
              <div className="mnOptions">
                {[copy.first, copy.follow].map((label, i) => (
                  <button
                    key={label}
                    aria-pressed={moment.question === i}
                    onClick={() => playAnswer(i)}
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
              {exploring ? (
                <div className="mnSunday">
                  <span>{ui(exploreCopy.sunday)}</span>
                  <b>
                    {report.prior.entries[6].steps} →{" "}
                    {report.current.entries[6].steps} {ui(copy.steps)}
                  </b>
                </div>
              ) : (
                <>
                  <div className="mnGain">
                    +{numerals(report.change ?? 0)}{" "}
                    <span>{ui(copy.change)}</span>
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
                </>
              )}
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
              {story || exploring ? (
                <div className="mnPrompt">
                  <b>{ui(exploreCopy.tomorrow)}</b>
                  <p lang={story?.code ?? "en"} translate="no">
                    {story?.notice ?? letter.notice}
                  </p>
                </div>
              ) : (
                <p>{ui(copy.invitation)}</p>
              )}
              <div className="mnPlan">
                <Footprints size={16} />
                {ui(exploreCopy.plan)} · {minutes} {ui(copy.min)} ·{" "}
                <span lang={voice} translate="no">
                  {guides[voice].native}
                </span>
              </div>
              <div className="mnActions">
                <button
                  className="mnPrimary"
                  onClick={() => finish(() => onWorkout(minutes, voice))}
                >
                  {ui(copy.walk)}
                  <ArrowRight size={16} />
                </button>
                <button onClick={() => finish(onSunday)}>
                  <MailOpen size={17} />
                  {storyCopy(initial).plan} · Cowork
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
                onClick={() => seekChapter(i)}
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
            onClick={() => {
              if (!playing) setExploring(false);
              go(complete ? 0 : time, !playing);
            }}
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
              onChange={(e) => go(+e.target.value, !exploring && playing)}
            />
          </div>
          <span translate="no">{clock(Math.floor(time))} / 01:00</span>
          {exploring && scene < scenes.length - 1 && (
            <button
              className="mnNext"
              aria-label={ui(exploreCopy.next)}
              onClick={() => seekChapter(scene + 1)}
            >
              <span>{ui(exploreCopy.next)}</span>
              <ArrowRight size={17} />
            </button>
          )}
        </div>
        <div className="mnDisclosure">
          {ui(copy.disclosure)}
          {partial && sound === "on" && (
            <span role="status"> · {ui(exploreCopy.unavailable)}</span>
          )}
        </div>
      </div>
    </dialog>
  );
}
