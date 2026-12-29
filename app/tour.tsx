"use client";
import { useCopy } from "./ui";

import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Footprints,
  LockKeyhole,
  LockKeyholeOpen,
  MailOpen,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import original from "../lib/amma.json";
import letter from "../lib/sample-letter.json";
import week from "../lib/sample-week.json";
import {
  clamp,
  chapters,
  lengthSeconds,
  peaks,
  questions,
  remainingClips,
  sceneAt,
  timeline,
  walkAt,
} from "../lib/tour.mjs";
import "./tour.css";

const words = original[0].words;
const cues = timeline(words);
const files = {
  original: "/amma0.wav",
  q1: "/tour-q1.wav",
  q2: "/tour-q2.wav",
};
type Done = () => void;
type Props = { close: Done; walk: Done; pair: Done; film: Done };

function useTransport() {
  const [time, setTime] = useState(0),
    [playing, setPlaying] = useState(true),
    [sound, setSound] = useState<"on" | "off" | "blocked" | "missing">("on");
  const [bars, setBars] = useState<number[]>([]);
  const [start, seek] = useState({ at: 0 });
  const position = useRef(0),
    context = useRef<AudioContext | null>(null),
    buffers = useRef<Record<string, AudioBuffer>>({});
  const [loaded, ready] = useState(false);
  function go(seconds: number, play = true) {
    const at = clamp(seconds, 0, lengthSeconds);
    position.current = at;
    setTime(at);
    seek({ at });
    setPlaying(play && at < lengthSeconds);
  }
  function listen() {
    const ctx = context.current;
    if (!ctx || sound === "missing") return;
    if (sound === "on") {
      setSound("off");
      return;
    }
    ctx
      .resume()
      .then(() => setSound("on"))
      .catch(() => setSound("blocked"));
  }
  useEffect(() => {
    if (!window.AudioContext) {
      setSound("missing");
      return;
    }
    const controller = new AbortController();
    let ctx: AudioContext;
    try {
      ctx = new AudioContext();
    } catch {
      setSound("missing");
      return;
    }
    context.current = ctx;
    const state = () => {
      if (!controller.signal.aborted)
        setSound((s) =>
          s === "off" || s === "missing"
            ? s
            : ctx.state === "running"
              ? "on"
              : "blocked",
        );
    };
    ctx.onstatechange = state;
    void ctx.resume().catch(state);
    state();
    void Promise.all(
      Object.entries(files).map(async ([key, file]) => {
        const r = await fetch(file, { signal: controller.signal });
        if (!r.ok) throw Error("Audio unavailable");
        const buffer = await ctx.decodeAudioData(await r.arrayBuffer());
        if (controller.signal.aborted) return;
        buffers.current[key] = buffer;
        if (key === "original") setBars(peaks(buffer.getChannelData(0)));
      }),
    )
      .then(() => {
        if (!controller.signal.aborted) ready(true);
      })
      .catch(() => {
        if (!controller.signal.aborted) setSound("missing");
      });
    function background() {
      if (document.hidden) setPlaying(false);
    }
    document.addEventListener("visibilitychange", background);
    return () => {
      controller.abort();
      document.removeEventListener("visibilitychange", background);
      ctx.onstatechange = null;
      void ctx.close();
      context.current = null;
    };
  }, []);
  useEffect(() => {
    if (!playing) return;
    const origin = performance.now() - start.at * 1000;
    let id = 0;
    function frame() {
      const next = clamp((performance.now() - origin) / 1000, 0, lengthSeconds);
      if (next - position.current >= 0.034 || next === lengthSeconds) {
        position.current = next;
        setTime(next);
      }
      if (next < lengthSeconds) id = requestAnimationFrame(frame);
      else setPlaying(false);
    }
    id = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(id);
  }, [start, playing]);
  useEffect(() => {
    const ctx = context.current;
    if (!ctx || !playing || sound !== "on" || !loaded) return;
    const now = ctx.currentTime;
    const sources = remainingClips(cues, position.current).map((cue) => {
      const source = ctx.createBufferSource();
      source.buffer = buffers.current[cue.file];
      source.connect(ctx.destination);
      source.start(now + cue.delay, cue.offset, cue.duration);
      return source;
    });
    return () => {
      for (const s of sources) {
        s.stop();
        s.disconnect();
      }
    };
  }, [playing, loaded, sound, start]);
  return {
    time,
    playing,
    sound,
    bars,
    listen,
    go,
    pause: () => setPlaying(false),
  };
}

function Jasmine({ size = 34 }: { size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 40 40">
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <ellipse
          key={a}
          cx="20"
          cy="10"
          rx="5.6"
          ry="9.6"
          fill="#fff9da"
          transform={`rotate(${a} 20 20)`}
        />
      ))}
      <circle cx="20" cy="20" r="4.3" fill="#ec9e35" />
    </svg>
  );
}
function Route({ t }: { t: number }) {
  const ui = useCopy();

  const [one, two] = walkAt(t);
  return (
    <div className="tourCities" aria-hidden="true">
      <div>
        <b>{ui("Amma")}</b>
        <span>{ui("Madurai")}</span>
        <em>
          {one} {ui("steps")}
        </em>
      </div>
      <div className="tourThread">
        <i style={{ width: one / 10 + "%" }} />
        <i style={{ width: two / 10 + "%" }} />
        <span>
          {two === 500 ? <Jasmine size={28} /> : <LockKeyhole size={16} />}
        </span>
      </div>
      <div>
        <b>{ui("You")}</b>
        <span>{ui("Chennai")}</span>
        <em>
          {two} {ui("steps")}
        </em>
      </div>
    </div>
  );
}
function Exchange({
  t,
  index,
  bars,
}: {
  t: number;
  index: number;
  bars: number[];
}) {
  const ui = useCopy();

  const q = questions[index - 1];
  const clip = cues[(index - 1) * 2 + 1];
  const elapsed = clamp(t - clip.at, 0, clip.duration);
  const point = clip.offset + elapsed;
  const answering = t >= clip.at;
  return (
    <div className="tourExchange">
      <span className="tourEyebrow">
        {index === 1 ? ui("Ask in English") : ui("Ask a follow-up")}
      </span>
      <h2>“{q.text}”</h2>
      <div className="tourWave" aria-hidden="true">
        {bars.map((height, i) => {
          const at = ((i + 0.5) * 9.9) / bars.length;
          return (
            <i
              key={i}
              style={{
                height: Math.max(3, height * 52),
                background:
                  at < clip.offset || at > clip.offset + clip.duration
                    ? "#ced4c9"
                    : point >= at
                      ? "#b6411b"
                      : "#285e50",
              }}
            />
          );
        })}
      </div>
      <div className="tourOrigin">
        <b>{ui("Original Tamil")}</b>
        <span>
          {clip.offset.toFixed(2)} – {(clip.offset + clip.duration).toFixed(2)}{" "}
          {ui("s")}
        </span>
      </div>
      {answering ? (
        <>
          <p lang="ta">
            {words.slice(q.first, q.last + 1).map((w, i) => (
              <span
                key={w.start}
                className={w.start <= point && point <= w.end ? "tourWord" : ""}
              >
                {w.text}
                {i + q.first === q.last ? "" : " "}
              </span>
            ))}
          </p>
          <p className="tourTranslation">{q.translation}</p>
        </>
      ) : (
        <p className="tourAnticipate">
          {index === 1
            ? ui("Hear the answer in Amma’s own recording.")
            : ui(
                "“On the way” still means her walk to the river. The mic can listen again after each answer.",
              )}
        </p>
      )}
    </div>
  );
}
export default function Tour({ close, walk, pair, film }: Props) {
  const ui = useCopy();

  const dialog = useRef<HTMLDialogElement>(null);
  const { time, playing, go, sound, bars, listen, pause } = useTransport();
  const index = sceneAt(time);
  const end = time === lengthSeconds;
  const muted = sound !== "on";
  const finish = (next: Done) => {
    pause();
    dialog.current?.close();
    next();
  };
  useEffect(() => {
    const d = dialog.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      className="walkTour"
      ref={dialog}
      aria-label={ui("Walk with Amma in 30 seconds")}
      onCancel={(e) => {
        e.preventDefault();
        finish(close);
      }}
    >
      <div className="tourTop">
        <div>
          <Footprints size={24} />
          Walk with Amma
        </div>
        <button aria-label={ui("Close tour")} onClick={() => finish(close)}>
          <X size={20} />
        </button>
      </div>
      <div className="tourSpread">
        <div className="tourLandscape">
          <Route t={time} />
        </div>
        <div className="tourSheet">
          <div className="tourPage" key={index} aria-live="polite">
            {index === 0 ? (
              <>
                <span className="tourEyebrow">
                  <Footprints size={17} />
                  {ui("A family relay")}
                </span>
                <h2>
                  {ui("Two cities.")}
                  <br />
                  {ui("One morning walk.")}
                </h2>
                <p>
                  {ui(
                    "Amma walks 500 steps and leaves you a voice note. Walk 500 of your own to hear it.",
                  )}
                </p>
                <div className="tourSeal">
                  {time < 5.3 ? (
                    <>
                      <LockKeyhole size={16} />
                      {ui("The river path · Locked")}
                    </>
                  ) : (
                    <>
                      <LockKeyholeOpen size={16} />
                      {ui("1,000 steps · Story unlocked")}
                    </>
                  )}
                </div>
              </>
            ) : index <= 2 ? (
              <Exchange t={time} index={index} bars={bars} />
            ) : index === 3 ? (
              <>
                <span className="tourEyebrow">
                  <MailOpen size={17} />
                  {ui("Sarvam Cowork · Sample")}
                </span>
                <h2>{ui("Amma’s Sunday Letter")}</h2>
                <div className="tourPaper">
                  <b>
                    {week.steps.toLocaleString("en-IN")} {ui("steps ·")}{" "}
                    {week.flowers} {ui("flowers together")}
                  </b>
                  <p>“{letter.letter.split("\n\n")[1].split(". ")[1]}”</p>
                </div>
                <p className="tourNote">
                  {ui("A keepsake made from the memories you choose.")}
                </p>
              </>
            ) : (
              <>
                <span className="tourEyebrow">
                  <Check size={16} />
                  {ui("Sunday’s challenge")}
                </span>
                <h2>{ui("A reason to walk tomorrow.")}</h2>
                <p>{letter.notice}</p>
                <p className="tourNote">
                  {ui("After 500 steps, record what you noticed.")}
                </p>
                <div className="tourChoices">
                  <button onClick={() => finish(pair)}>
                    {ui("Pair with family")} <ArrowRight size={16} />
                  </button>
                  <button onClick={() => finish(walk)}>
                    {ui("Walk solo")}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
      <div className="tourConsole">
        <div className="tourMeter">
          <input
            type="range"
            min={0}
            max={lengthSeconds}
            step={0.1}
            value={time}
            aria-label={ui("Tour position")}
            aria-valuetext={
              Math.floor(time) + ui(" seconds, ") + chapters[index].title
            }
            onChange={(e) => go(+e.target.value, playing)}
          />
          {chapters.map((c, i) => {
            const until = chapters[i + 1]?.at ?? lengthSeconds;
            return (
              <div key={c.at} style={{ flex: until - c.at }}>
                <i
                  style={{
                    width: 100 * clamp((time - c.at) / (until - c.at)) + "%",
                  }}
                />
              </div>
            );
          })}
        </div>
        <div className="tourControls">
          <button
            aria-label={ui("Previous chapter")}
            disabled={index === 0 && time < 0.1}
            onClick={() => go(chapters[Math.max(0, index - 1)].at)}
          >
            <ChevronLeft />
          </button>
          <button
            className="tourToggle"
            aria-label={
              end
                ? ui("Replay tour")
                : playing
                  ? ui("Pause tour")
                  : ui("Resume tour")
            }
            onClick={() => (playing ? pause() : go(end ? 0 : time))}
          >
            {end ? <RotateCcw /> : playing ? <Pause /> : <Play />}
          </button>
          <button
            aria-label={ui("Next chapter")}
            disabled={index === 4}
            onClick={() => go(chapters[index + 1].at)}
          >
            <ChevronRight />
          </button>
          <span>0:{String(Math.floor(time)).padStart(2, "0")} / 0:30</span>
          <button
            className="tourVolume"
            aria-label={muted ? ui("Enable tour sound") : ui("Mute tour")}
            disabled={sound === "missing"}
            onClick={listen}
          >
            {muted ? <VolumeX /> : <Volume2 />}
          </button>
          <button onClick={() => finish(film)} className="tourFilm">
            {ui("Watch the film")} <ArrowRight size={15} />
          </button>
        </div>
        <div className="tourInfo">
          {sound === "missing"
            ? ui("Audio unavailable · Captions only")
            : sound === "blocked"
              ? ui("Tap the speaker for sound")
              : ui("Simulated steps · Fictional voices · Recorded results")}
        </div>
      </div>
    </dialog>
  );
}
