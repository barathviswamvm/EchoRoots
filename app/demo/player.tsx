"use client";

import { useEffect, useRef, useState } from "react";
import { Captions, Hand, Play, RotateCcw } from "lucide-react";
import cues from "./cues.json";
import s from "./player.module.css";

export default function Player() {
  const player = useRef<HTMLVideoElement>(null);
  const tapButton = useRef<HTMLButtonElement>(null);
  const [guided, setGuided] = useState(false);
  const [stop, setStop] = useState<number | null>(null);
  const [ready, setReady] = useState(false);
  const [started, setStarted] = useState(false);
  const [starting, setStarting] = useState(false);
  const [ended, setEnded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [mode, setMode] = useState<TextTrackMode>("disabled");
  const [caption, setCaption] = useState("");

  useEffect(() => {
    const video = player.current;
    if (!video) return;
    setReady(true);
    const track = video.textTracks[0];
    if (!track) return;
    let restoreInline = false;

    function syncCaptions() {
      setMode(track.mode);
      setCaption((track.activeCues?.[0] as VTTCue | undefined)?.text ?? "");
    }
    // Keep inline captions clear of the recorded buttons. In a native
    // fullscreen player or picture-in-picture, only native cues are visible.
    function enterNative() {
      if (track.mode !== "hidden") return;
      restoreInline = true;
      track.mode = "showing";
    }
    function exitNative() {
      if (restoreInline && track.mode === "showing") track.mode = "hidden";
      restoreInline = false;
    }
    function fullscreenChanged() {
      if (document.fullscreenElement === video) enterNative();
      else exitNative();
    }

    syncCaptions();
    track.addEventListener("cuechange", syncCaptions);
    video.textTracks.addEventListener("change", syncCaptions);
    document.addEventListener("fullscreenchange", fullscreenChanged);
    video.addEventListener("webkitbeginfullscreen", enterNative);
    video.addEventListener("webkitendfullscreen", exitNative);
    video.addEventListener("enterpictureinpicture", enterNative);
    video.addEventListener("leavepictureinpicture", exitNative);
    return () => {
      track.removeEventListener("cuechange", syncCaptions);
      video.textTracks.removeEventListener("change", syncCaptions);
      document.removeEventListener("fullscreenchange", fullscreenChanged);
      video.removeEventListener("webkitbeginfullscreen", enterNative);
      video.removeEventListener("webkitendfullscreen", exitNative);
      video.removeEventListener("enterpictureinpicture", enterNative);
      video.removeEventListener("leavepictureinpicture", exitNative);
    };
  }, []);

  const cue = stop === null ? null : cues[stop];

  useEffect(() => {
    const video = player.current;
    if (!video || !guided) return;
    let frame = 0;
    let next = 0;

    function locate() {
      next = cues.findIndex((c) => c.at >= video!.currentTime - 0.025);
      setStop(null);
    }

    function check() {
      const el = video!;
      if (el.paused || el.seeking || !cues[next]) return;
      if (el.currentTime >= cues[next].at) {
        // Native fullscreen and picture-in-picture cannot display HTML targets.
        if (
          document.fullscreenElement === el ||
          document.pictureInPictureElement === el ||
          (el as HTMLVideoElement & { webkitDisplayingFullscreen?: boolean })
            .webkitDisplayingFullscreen
        ) {
          next++;
          return;
        }
        el.pause();
        setStop(next++);
      }
    }

    function tick() {
      check();
      if (!video!.paused && cues[next]) frame = requestAnimationFrame(tick);
    }

    function play() {
      cancelAnimationFrame(frame);
      setStop(null);
      tick();
    }

    locate();
    if (!video.paused) play();
    video.addEventListener("play", play);
    video.addEventListener("timeupdate", check);
    video.addEventListener("seeking", locate);
    video.addEventListener("seeked", play);
    return () => {
      cancelAnimationFrame(frame);
      video.removeEventListener("play", play);
      video.removeEventListener("timeupdate", check);
      video.removeEventListener("seeking", locate);
      video.removeEventListener("seeked", play);
    };
  }, [guided]);

  function run(tap: boolean, restart = false) {
    const video = player.current;
    if (!video) return;
    if (!started) setStarting(true);
    setGuided(tap);
    setStop(null);
    setEnded(false);
    setBlocked(false);
    if (video.error) {
      setFailed(false);
      video.load();
    }
    if (restart || video.ended) video.currentTime = 0;
    void video.play().catch((error) => {
      if (error.name !== "AbortError" && !video.error) {
        setStarting(false);
        setBlocked(true);
      }
    });
  }

  function advance() {
    tapButton.current?.focus({ preventScroll: true });
    run(true);
  }

  return (
    <div className={s.player}>
      <div className={s.stage}>
        <video
          ref={player}
          width="1920"
          height="1080"
          controls={started && !cue}
          playsInline
          preload="metadata"
          aria-label="Walk with Amma demo with simulated steps and fictional voices"
          poster="/meet-me-halfway.jpg"
          src="/final-walk.mp4"
          onPlaying={() => {
            setStarted(true);
            setStarting(false);
            setBlocked(false);
            setEnded(false);
          }}
          onSeeking={() => setEnded(false)}
          onEnded={() => {
            setStop(null);
            setEnded(true);
          }}
          onError={() => {
            setStarting(false);
            setStop(null);
            setFailed(true);
          }}
        >
          <track
            kind="captions"
            label="English"
            srcLang="en"
            src="/final-walk.vtt"
          />
        </video>
        {!started && !failed && (
          <a
            className={s.cover}
            href="/final-walk.mp4"
            aria-label="Play the 100-second film"
            onClick={(event) => {
              if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
                return;
              event.preventDefault();
              run(false);
            }}
          >
            <span>
              <Play aria-hidden fill="currentColor" />
            </span>
          </a>
        )}
        {cue && (
          <button
            type="button"
            className={s.ring}
            style={{ left: cue.x + "%", top: cue.y + "%" }}
            aria-label={"Tap here to continue · " + cue.label}
            onClick={advance}
          />
        )}
      </div>
      {mode === "hidden" && (
        <div className={s.caption} data-subtitles>
          {caption}
        </div>
      )}
      <div className={s.controls}>
        <div className={s.modes} role="group" aria-label="Demo playback">
          <button
            type="button"
            disabled={!ready}
            aria-pressed={!guided}
            onClick={() => run(false)}
          >
            <Play aria-hidden size={16} /> Watch
          </button>
          <button
            ref={tapButton}
            type="button"
            disabled={!ready}
            aria-pressed={guided}
            onClick={() => run(true)}
          >
            <Hand aria-hidden size={17} /> Tap along
          </button>
        </div>
        <button
          type="button"
          disabled={!ready}
          className={s.reset}
          aria-label="English captions"
          title="English captions"
          aria-pressed={mode !== "disabled"}
          onClick={() => {
            const track = player.current?.textTracks[0];
            if (track)
              track.mode = track.mode === "disabled" ? "hidden" : "disabled";
          }}
        >
          <Captions aria-hidden size={21} />
        </button>
        <button
          type="button"
          disabled={!ready}
          className={s.reset}
          aria-label="Restart film"
          title="Restart film"
          onClick={() => run(guided, true)}
        >
          <RotateCcw aria-hidden size={18} />
        </button>
        <div className={s.prompt} aria-live="polite" aria-atomic="true">
          {failed ? (
            <span>
              Can’t load the film. <a href="/final-walk.mp4">Open the video</a>{" "}
              or restart.
            </span>
          ) : starting ? (
            <span>Starting the film…</span>
          ) : blocked ? (
            <span>Press play on the video to continue.</span>
          ) : ended ? (
            <button type="button" onClick={() => run(guided, true)}>
              Play again
            </button>
          ) : cue && stop !== null ? (
            <button type="button" onClick={advance}>
              <span>
                {stop + 1} / {cues.length}
              </span>
              {cue.label}
            </button>
          ) : guided ? (
            <span>Tap the ring or the button here when the film pauses.</span>
          ) : (
            <span>Watch straight through or pause for seven taps.</span>
          )}
        </div>
      </div>
    </div>
  );
}
