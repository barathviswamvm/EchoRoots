"use client";
import { useCopy } from "./ui";

import { useState, useEffect } from "react";
import { Play, Pause, Repeat2 } from "lucide-react";
import { flushSync } from "react-dom";
import peaks from "../lib/peaks.json";

export default function Duet({
  id,
  player,
  title,
  autoPlay = false,
}: {
  id: string;
  player: React.RefObject<HTMLAudioElement | null>;
  title: string;
  autoPlay?: boolean;
}) {
  const ui = useCopy();

  const [english, toggle] = useState(false),
    [playing, setPlaying] = useState(false),
    [time, at] = useState(0),
    [duration, length] = useState(9.9),
    [both, chain] = useState(false),
    [error, warn] = useState("");
  const key = id + (english ? "-en" : "");
  function play(a: HTMLAudioElement) {
    warn("");
    void a.play().catch((e) => {
      if (e.name !== "AbortError")
        warn("Tap play to listen, or choose the other track.");
    });
  }
  function change(next: boolean, together = false) {
    const a = player.current;
    if (!a) return;
    a.pause();
    // Commit one source change inside the gesture, before starting playback.
    flushSync(() => {
      chain(together);
      toggle(next);
      at(0);
    });
    if (next === english) a.currentTime = 0;
    play(a);
  }
  useEffect(() => {
    const a = player.current;
    function hide() {
      if (document.hidden) {
        a?.pause();
        chain(false);
      }
    }
    document.addEventListener("visibilitychange", hide);
    return () => {
      a?.pause();
      document.removeEventListener("visibilitychange", hide);
    };
  }, [player]);
  return (
    <div className="duet">
      <div
        className="tracks"
        role="group"
        aria-label={ui("Choose story audio")}
      >
        <button aria-pressed={!english} onClick={() => change(false)}>
          {ui("Tamil · Original")}
        </button>
        <button aria-pressed={english} onClick={() => change(true)}>
          {ui("English · AI dub")}
        </button>
      </div>
      <audio
        ref={player}
        aria-label={title}
        autoPlay={autoPlay}
        preload="metadata"
        src={"/" + key + ".wav"}
        onTimeUpdate={(e) => at(e.currentTarget.currentTime)}
        onDurationChange={(e) => {
          if (Number.isFinite(e.currentTarget.duration))
            length(e.currentTarget.duration);
        }}
        onPlay={() => {
          setPlaying(true);
          warn("");
        }}
        onPause={() => setPlaying(false)}
        onError={() => warn("Track unavailable. Try the other language.")}
        onEnded={() => {
          if (
            both &&
            !english &&
            !document.hidden &&
            !document.querySelector("dialog[open]")
          )
            change(true);
          else chain(false);
        }}
      />
      <div className="waveRow">
        <button
          className="listenPlay"
          aria-label={
            (playing ? ui("Pause ") : ui("Play ")) +
            (english ? ui("English translation") : ui("Tamil original"))
          }
          onClick={() => {
            const a = player.current;
            if (a) a.paused ? play(a) : a.pause();
          }}
        >
          {playing ? (
            <Pause size={17} fill="currentColor" />
          ) : (
            <Play size={17} fill="currentColor" />
          )}
        </button>
        <div className="soundTrace">
          <svg
            aria-hidden="true"
            viewBox="0 0 304 44"
            preserveAspectRatio="none"
          >
            {peaks[key as keyof typeof peaks].map((h, i) => (
              <rect
                key={i}
                x={i * 4}
                y={22 - h / 2}
                width={2.6}
                rx={1.2}
                height={h}
                fill={i / 76 < time / duration ? "#b6411b" : "#668579"}
              />
            ))}
          </svg>
          <input
            type="range"
            aria-label={ui("Story position")}
            min={0}
            max={duration}
            step={0.1}
            value={time}
            aria-valuetext={
              time.toFixed(1) + ui(" seconds of ") + duration.toFixed(1)
            }
            onChange={(e) => {
              if (player.current) player.current.currentTime = +e.target.value;
              at(+e.target.value);
            }}
          />
        </div>
        <time>
          0:{Math.floor(time).toString().padStart(2, "0")} / 0:
          {Math.ceil(duration).toString().padStart(2, "0")}
        </time>
      </div>
      <div className="bothRow">
        <button
          onClick={() => (both ? chain(false) : change(false, true))}
          aria-pressed={both}
        >
          <Repeat2 size={17} />
          {both ? ui("Cancel queue") : ui("Play both")}
        </button>
        <small aria-live="polite">
          {both
            ? ui("Up next · English")
            : english
              ? ui("AI narrator · Content Studio")
              : ui("Original · Fictional voice")}
        </small>
      </div>
      {error && <small role="alert">{ui(error)}</small>}
    </div>
  );
}
