"use client";

import { useRef, useState } from "react";
import { ArrowRight, Download, Play } from "lucide-react";
import s from "./judge.module.css";

const chapters = [
  [0, "Two cities, one habit", "Amma walks at sunrise. Anu walks at dusk."],
  [11, "Hear the halfway point", "Try a voice note before pairing."],
  [18.38, "Walk on your own", "Set a goal or use the screen-off timer."],
  [30.2, "A guide in your language", "Follow a spoken warm-up in Tamil."],
  [38.04, "Invite family", "Amma leaves a note at 175 of 350."],
  [47.38, "One more step", "Watch 749 turn into 750."],
  [57.31, "The 500-step story", "Each walker finishes 500 steps."],
  [61.43, "Ask a follow-up", "Two English questions, one Hindi recording."],
  [79.17, "A week together", "Five walks, two rest days and a letter."],
] as const;

const formats = { HD: "/halfway-hd.mp4", "4K": "/halfway-4k.mp4" };
type Format = keyof typeof formats;

export default function Film() {
  const ref = useRef<HTMLVideoElement>(null);
  const restoreCaptions = useRef<boolean | null>(null);
  const [at, setAt] = useState(0);
  const [quality, setQuality] = useState<Format>();
  const [failed, setFailed] = useState(false);

  function changeFormat(next: Format) {
    const video = ref.current!;
    const position = video.currentTime;
    const playing = !video.paused;
    // WebKit can reset the selected caption track when the source changes.
    restoreCaptions.current ??= Array.from(video.textTracks).some(
      (t) =>
        (t.kind === "captions" || t.kind === "subtitles") &&
        t.mode === "showing",
    );
    setFailed(false);
    setQuality(next);
    video.src = formats[next];
    video.currentTime = position;
    if (playing) void video.play().catch(() => {});
  }

  function playFrom(time: number) {
    const video = ref.current!;
    const bounds = video.getBoundingClientRect();
    if (bounds.top < 0 || bounds.bottom > window.innerHeight)
      video.scrollIntoView({ block: "center" });
    video.currentTime = time;
    void video.play().catch(() => {});
  }

  return (
    <div className={s.grid}>
      <div>
        <video
          controls
          playsInline
          preload="metadata"
          ref={ref}
          poster="/halfway.jpg"
          aria-label="Meet Me Halfway, a 96-second Walk with Amma film"
          onLoadedMetadata={({ currentTarget }) => {
            setQuality(currentTarget.videoWidth >= 3840 ? "4K" : "HD");
          }}
          onLoadedData={({ currentTarget }) => {
            const enabled = restoreCaptions.current;
            if (enabled === null) return;
            restoreCaptions.current = null;
            for (const track of Array.from(currentTarget.textTracks)) {
              if (track.kind === "subtitles" || track.kind === "captions")
                track.mode =
                  enabled && track.kind === "captions" ? "showing" : "disabled";
            }
          }}
          onError={({ currentTarget }) => {
            if (currentTarget.currentSrc.endsWith(formats["4K"]))
              changeFormat("HD");
            else setFailed(true);
          }}
          onTimeUpdate={(e) => setAt(e.currentTarget.currentTime)}
        >
          <source
            media="(min-width: 1024px)"
            src={formats["4K"]}
            type="video/mp4"
          />
          <source src={formats.HD} type="video/mp4" />
          <track
            kind="captions"
            srcLang="en"
            label="English"
            src="/halfway.vtt"
            default
          />
        </video>
        <div className={s.controls}>
          <div role="group" aria-label="Playback quality">
            {(["HD", "4K"] as const).map((format) => (
              <button
                key={format}
                type="button"
                aria-pressed={quality === format}
                onClick={() => {
                  if (quality !== format || failed) changeFormat(format);
                }}
              >
                {format}
              </button>
            ))}
          </div>
          <a href="https://github.com/barathviswamvm/EchoRoots/releases/download/meet-me-halfway-4k/Walk-with-Amma-Halfway-4K.mp4">
            <Download size={16} aria-hidden="true" /> 4K master · 132 MB
          </a>
        </div>
        {failed && (
          <small role="alert">
            Playback failed. Try HD or download the film.
          </small>
        )}
        <small>
          1 min 36 sec · English captions · App screens with simulated steps and
          fictional voices
        </small>
      </div>
      <div className={s.chapters}>
        {chapters.map(([time, label, detail], i) => (
          <button
            key={time}
            aria-current={
              at >= time && at < (chapters[i + 1]?.[0] ?? Infinity)
                ? "step"
                : undefined
            }
            onClick={() => playFrom(time)}
          >
            <span>
              <Play size={13} aria-hidden="true" />
              {Math.floor(time / 60)}:
              {String(Math.floor(time % 60)).padStart(2, "0")}
            </span>
            <span>
              <b>{label}</b>
              <small>{detail}</small>
            </span>
          </button>
        ))}
        <a href="/#twenty">
          Walk your first 20 steps <ArrowRight size={17} />
        </a>
      </div>
    </div>
  );
}
