"use client";
import { useEffect, useRef, useState, type RefObject } from "react";
import { AudioLines, Headphones, Pause, Play, RotateCcw } from "lucide-react";
import chapters from "../lib/chapters.json";
import type { LocalStory } from "../lib/family-stories";
import { useCopy } from "./ui";

const clock = (sec: number) =>
  Math.floor(sec / 60) + ":" + String(Math.floor(sec % 60)).padStart(2, "0");
export default function ChapterPlayer({
  current,
  audio,
}: {
  current: LocalStory;
  audio: RefObject<HTMLAudioElement | null>;
}) {
  const ui = useCopy();
  const chapter = chapters[current.id as keyof typeof chapters];
  const [time, tick] = useState(0);
  const [answer, choose] = useState<number | null>(null);
  const [playing, play] = useState(false);
  const [error, failed] = useState(false);
  const end = useRef<number | null>(null);
  const nextSeek = useRef<number | null>(null);
  const cursor = useRef(0);
  const cueIndex = chapter?.cues.findLastIndex((c) => c.start <= time) ?? 0;
  const caption = chapter?.cues[Math.max(cueIndex, 0)];
  useEffect(() => {
    const el = audio.current;
    const quiet = () => {
      if (document.hidden) el?.pause();
    };
    document.addEventListener("visibilitychange", quiet);
    return () => {
      document.removeEventListener("visibilitychange", quiet);
      el?.pause();
    };
  }, [audio]);
  useEffect(() => {
    if (!playing) return;
    const el = audio.current!;
    let frame: number;
    function loop() {
      if (el.paused) return;
      if (!el.seeking && nextSeek.current === null) {
        if (end.current !== null && el.currentTime >= end.current) {
          el.pause();
          tick(end.current);
          end.current = null;
          return;
        }
        if (Math.abs(el.currentTime - cursor.current) >= 0.075) {
          cursor.current = el.currentTime;
          tick(cursor.current);
        }
      }
      frame = requestAnimationFrame(loop);
    }
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [playing, audio]);
  if (!chapter || !caption) return <p>{current.translated}</p>;
  function seek(at: number) {
    const el = audio.current!;
    cursor.current = at;
    tick(at);
    if (!el.readyState) nextSeek.current = at;
    else {
      nextSeek.current = null;
      el.currentTime = at;
    }
  }
  function listen(at: number, clip: number | null = null) {
    const el = audio.current!;
    failed(false);
    if (el.error) el.load();
    choose(clip);
    end.current =
      clip === null ? null : chapter.cues[chapter.answers[clip]].end;
    seek(at);
    void el.play().catch((e) => {
      if (e.name !== "AbortError") failed(true);
    });
  }
  const done = time >= chapter.seconds - 0.03;
  const action = playing
    ? ui("Pause")
    : done
      ? ui("Replay")
      : time > 0
        ? ui("Resume")
        : ui("Play");
  return (
    <div data-chapter={current.id} lang={current.code}>
      <audio
        preload="none"
        src={chapter.audio}
        ref={audio}
        onLoadedMetadata={() => {
          if (nextSeek.current !== null) seek(nextSeek.current);
        }}
        onPause={() => play(false)}
        onPlaying={() => play(true)}
        onError={() => failed(true)}
        onEnded={() => {
          tick(chapter.seconds);
          play(false);
          end.current = null;
        }}
      />
      <div className="wsPlayer">
        <button
          aria-label={action + " · " + current.title}
          title={action}
          onClick={() =>
            audio.current && !audio.current.paused && !audio.current.ended
              ? audio.current.pause()
              : listen(done || audio.current?.ended ? 0 : time)
          }
        >
          {playing ? (
            <Pause />
          ) : done ? (
            <RotateCcw />
          ) : (
            <Play fill="currentColor" />
          )}
        </button>
        <div>
          <b>
            <Headphones size={15} />
            {ui("Fictional voice")} · {clock(time)} / {clock(chapter.seconds)}
          </b>
          <div className="wsRail">
            <span className="wsWave" aria-hidden>
              {chapter.peaks.map((h, i) => (
                <i
                  key={i}
                  style={{
                    height: 10 + h * 89 + "%",
                    backgroundColor:
                      i / 56 < time / chapter.seconds ? "#af4d22" : "#407d69",
                  }}
                />
              ))}
            </span>
            <input
              aria-label={current.title}
              aria-valuetext={clock(time) + " / " + clock(chapter.seconds)}
              type="range"
              min={0}
              max={chapter.seconds}
              step={0.01}
              value={time}
              onChange={(e) => {
                end.current = null;
                choose(null);
                seek(e.currentTarget.valueAsNumber);
              }}
            />
          </div>
        </div>
      </div>
      {error && (
        <p role="alert">{ui("Some audio is unavailable. Captions are on.")}</p>
      )}
      <div className="wsCaption" translate="no">
        <small>
          {clock(caption.start)} · {cueIndex + 1} / {chapter.cues.length}
        </small>
        <p>{caption.text}</p>
      </div>
      {[current.q1, current.q2].map((q, i) => {
        const cue = chapter.cues[chapter.answers[i]];
        const active = answer === i && playing;
        return (
          <button
            key={q}
            className="wsAsk"
            aria-pressed={active}
            onClick={() =>
              active ? audio.current?.pause() : listen(cue.start, i)
            }
          >
            {active ? <Pause size={18} /> : <AudioLines size={18} />}
            <span>{q}</span>
            <small>{clock(cue.start)}</small>
          </button>
        );
      })}
      <details className="wsScript">
        <summary>{ui("Transcript")}</summary>
        {current.code !== "en" && (
          <details>
            <summary>{ui("English")}</summary>
            <p lang="en">{chapter.english}</p>
          </details>
        )}
        <div>
          {chapter.cues.map((cue, i) => (
            <button
              key={cue.start}
              aria-current={i === cueIndex ? "true" : undefined}
              onClick={() => listen(cue.start)}
            >
              <small>{clock(cue.start)}</small>
              <span>{cue.text}</span>
            </button>
          ))}
        </div>
      </details>
    </div>
  );
}
