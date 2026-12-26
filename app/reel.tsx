"use client";
import { isDemoStory } from "../lib/journey.mjs";
import { useCopy } from "./ui";

import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Clapperboard,
  Download,
  Film,
  Share2,
  X,
} from "lucide-react";
import type { Memory } from "../lib/archive";
import { guides } from "../lib/guides";
import { nameOf } from "../lib/locales.mjs";
import { keepsake } from "../lib/sunday.mjs";
import letter from "../lib/sample-letter.json";
import {
  amplitude,
  playbackGain,
  chapters,
  formatFor,
  intro,
  reelWeek,
  renderer,
  sampleDays,
  voiceTrack,
} from "../lib/reel.mjs";
import "./reel.css";
import "@fontsource/caveat/latin-500.css";
import { GardenArt } from "./garden-art";
import { Landscape } from "./footsteps-landscape";
import { illustratedRoute } from "../lib/journey.mjs";
import { stageFor } from "../lib/garden.mjs";

async function snapshot(node: SVGSVGElement) {
  const copy = node.cloneNode(true) as SVGSVGElement;
  const { width, height } = node.viewBox.baseVal;
  copy.setAttribute("width", String(width * 2));
  copy.setAttribute("height", String(height * 2));
  const url = URL.createObjectURL(
    new Blob([new XMLSerializer().serializeToString(copy)], {
      type: "image/svg+xml;charset=utf-8",
    }),
  );
  try {
    return await art(url);
  } finally {
    URL.revokeObjectURL(url);
  }
}

type Props = {
  steps: number[];
  partner?: { name: string; steps: number[] };
  stories: Memory[];
  today: string;
  language: string;
  quiet?: () => void;
};
type Finished = { url: string; file: File };
function art(path: string) {
  const img = new Image();
  img.src = path;
  return img.decode().then(() => img);
}
function lastLetter() {
  try {
    return keepsake.parse(
      JSON.parse(localStorage.getItem("amma:letter:v1") || "null"),
    );
  } catch {
    return null;
  }
}
function createMovie(
  canvas: HTMLCanvasElement,
  context: AudioContext,
  stream: MediaStream,
  type: string,
  signal: AbortSignal,
  draw: (t: number) => void,
  update: (percent: number) => void,
  duration: number,
  base: number,
) {
  return new Promise<Blob>((resolve, reject) => {
    const recorder = new MediaRecorder(stream, {
      mimeType: type,
      videoBitsPerSecond: 3600000,
      audioBitsPerSecond: 128000,
    });
    const parts: Blob[] = [];
    let id = 0;
    const stop = () => {
      window.clearInterval(id);
      signal.removeEventListener("abort", stop);
      if (recorder.state !== "inactive") recorder.stop();
    };
    recorder.ondataavailable = (e) => {
      if (e.data.size) parts.push(e.data);
    };
    recorder.onerror = () => {
      stop();
      reject(Error("Recording failed. Try another browser or a shorter note."));
    };
    recorder.onstop = () => {
      const result = new Blob(parts, { type: type.split(";")[0] });
      if (signal.aborted || !result.size) reject(Error("Video canceled."));
      else resolve(result);
    };
    draw(0);
    if (
      !canvas.width ||
      !stream.getAudioTracks().length ||
      !stream.getVideoTracks().length
    )
      throw Error("This browser could not include audio and video.");
    recorder.start();
    signal.addEventListener("abort", stop, { once: true });
    // Use the same clock for the drawing and original audio so long renders stay in sync.
    id = window.setInterval(() => {
      const elapsed = Math.max(0, context.currentTime - base);
      if (context.state !== "running") {
        stop();
        reject(Error("Audio was paused. Keep the app open and try again."));
        return;
      }
      draw(elapsed);
      update(Math.min(100, Math.floor((elapsed / duration) * 100)));
      if (elapsed >= duration) stop();
    }, 1000 / 24);
  });
}

function ReelStudio({
  steps,
  partner,
  stories,
  today,
  language,
  onClose,
}: Props & { onClose: () => void }) {
  const ui = useCopy();

  const dialog = useRef<HTMLDialogElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    job = useRef<AbortController | null>(null);
  const [sample, mode] = useState(true),
    [selected, pick] = useState(["", ""]),
    [approved, allow] = useState(false),
    [include, pair] = useState(false);
  const [lang, choose] = useState(guides[language] ? language : "en"),
    [translated, translate] = useState(false);
  const [saved] = useState(lastLetter),
    [useLetter, attach] = useState(false);
  const [busy, render] = useState(false),
    [progress, update] = useState(0),
    [result, finish] = useState<Finished | null>(null),
    [error, warn] = useState("");
  const [canShare, available] = useState(false);
  const personal = stories.filter(
    (s) => !isDemoStory(s) && s.clip?.size && s.transcript?.trim(),
  );
  const notes = selected
    .map((id) => personal.find((m) => m.id === id))
    .filter((x): x is Memory => !!x);
  const translatedOk =
    notes.length > 0 && notes.every((m) => !!m.translated?.trim());
  const ownQuestion =
    notes[0]?.question?.trim() || "What should we look for on our next walk?";
  const question = sample
    ? letter.question
    : useLetter && saved
      ? saved.question
      : ownQuestion;
  const week = reelWeek(
    sample ? sampleDays : steps,
    !sample && include ? partner?.steps : undefined,
  );
  const plates = useRef<HTMLDivElement>(null);
  const chaptersArt = illustratedRoute(
    sample
      ? { translated: "A temple, the river and jasmine." }
      : notes[0] || { title: "Our walk" },
  );
  const flowers = week.flowers.filter(Boolean).length;
  const [type] = useState(() =>
    typeof MediaRecorder === "undefined" ||
    typeof HTMLCanvasElement.prototype.captureStream !== "function" ||
    typeof AudioContext === "undefined"
      ? ""
      : formatFor((t: string) => MediaRecorder.isTypeSupported(t)),
  );
  useEffect(() => {
    dialog.current?.scrollTo(0, 0);
  }, [busy, result]);
  const ready =
    sample ||
    (approved &&
      !!selected[0] &&
      notes.length === selected.filter(Boolean).length);
  useEffect(() => {
    const d = dialog.current;
    d?.showModal();
    const hidden = () => {
      if (document.hidden && job.current) {
        job.current.abort();
        warn("Video stopped. Keep the app visible while making a reel.");
        render(false);
      }
    };
    document.addEventListener("visibilitychange", hidden);
    return () => {
      job.current?.abort();
      document.removeEventListener("visibilitychange", hidden);
      d?.close();
    };
  }, []);
  useEffect(
    () => () => {
      if (result) URL.revokeObjectURL(result.url);
    },
    [result],
  );

  async function make() {
    if (!ready || busy || !type || !canvas.current) return;
    const target = canvas.current;
    const ctrl = new AbortController();
    job.current = ctrl;
    const resources: MediaStreamTrack[] = [];
    let ctx: AudioContext | undefined;
    render(true);
    update(0);
    warn("");
    try {
      const ac = (ctx = new AudioContext({ sampleRate: 48000 }));
      await ac.resume();
      if (ctrl.signal.aborted) return;
      const pictures = await Promise.all([
        art("/river.webp"),
        art("/paati.webp"),
        ...Array.from(plates.current!.querySelectorAll("svg")).map(snapshot),
        document.fonts.load("500 44px Caveat"),
        document.fonts.load('500 39px "DM Sans"'),
        document.fonts.load("500 39px Fraunces"),
        document.fonts.load('400 39px "Noto Sans Tamil"', "அம்மா"),
      ]);
      const sources = sample
        ? [
            {
              clip: await fetch("/amma0.wav").then((r) => {
                if (!r.ok)
                  throw Error("Sample unavailable. Check your connection.");
                return r.blob();
              }),
              caption: guides[lang].captions[0],
            },
          ]
        : notes.map((note) => voiceTrack(note, translated && translatedOk));
      const tracks = await Promise.all(
        sources.map(async (input) => {
          const audio = await ac.decodeAudioData(
            await input.clip.arrayBuffer(),
          );
          const chunks = sample ? input.caption.split(/(?<=[.।!?])\s+/u) : [];
          return {
            caption: input.caption,
            audio,
            peaks: amplitude(audio),
            ...(chunks.length === 2 ? { split: chunks, cue: 5.96 } : {}),
          };
        }),
      );
      if (ctrl.signal.aborted) return;
      const plan = chapters(tracks.map((track) => track.audio.duration));
      const paint = renderer(
        target,
        pictures,
        week,
        tracks,
        plan,
        question,
        sample,
        sample ? letter.week : today,
      );
      const sink = ac.createMediaStreamDestination();
      resources.push(...sink.stream.getAudioTracks());
      resources.push(...target.captureStream(24).getVideoTracks());
      const stream = new MediaStream(resources);
      const base = ac.currentTime + 0.12;
      // Keep an audio track through the title and closing card on mobile recorders.
      const silence = ac.createConstantSource();
      silence.offset.value = 0;
      silence.connect(sink);
      silence.start();
      silence.stop(base + plan.total);
      tracks.forEach(({ audio }, i) => {
        const voice = ac.createBufferSource();
        voice.buffer = audio;
        const gain = ac.createGain();
        gain.gain.value = playbackGain(audio);
        voice.connect(gain).connect(sink);
        voice.start(base + plan.scenes[i].start);
      });
      const blob = await createMovie(
        target,
        ac,
        stream,
        type,
        ctrl.signal,
        paint,
        update,
        plan.total,
        base,
      );
      if (ctrl.signal.aborted) return;
      const file = new File(
        [blob],
        "Walk-with-Amma-" +
          (sample ? "sample" : today) +
          (blob.type === "video/mp4" ? ".mp4" : ".webm"),
        { type: blob.type },
      );
      try {
        available(!!navigator.canShare?.({ files: [file] }));
      } catch {
        available(false);
      }
      finish({ file, url: URL.createObjectURL(blob) });
    } catch {
      if (!ctrl.signal.aborted)
        warn(
          "This reel couldn’t be made. Check your connection, keep this tab visible or try a recent version of Chrome or Safari.",
        );
    } finally {
      resources.forEach((track) => track.stop());
      void ctx?.close().catch(() => {});
      if (job.current === ctrl) {
        job.current = null;
        if (!ctrl.signal.aborted) render(false);
      }
    }
  }
  const reset = () => {
    allow(false);
    warn("");
  };
  const stop = () => {
    job.current?.abort();
    render(false);
    warn("");
  };
  const duration = sample
    ? 18
    : Math.ceil(
        intro +
          5.2 +
          notes.reduce(
            (n, m) => n + Math.max(0, (m.clip!.size - 44) / 32000),
            0,
          ),
      );
  return (
    <dialog
      className="reelDialog"
      ref={dialog}
      aria-labelledby="reel-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <div className="reelTop">
        <span>
          <Film size={16} />
          {ui("FAMILY MEMORY REEL")}
        </span>
        <button aria-label={ui("Close reel")} onClick={onClose}>
          <X size={20} />
        </button>
      </div>
      <div ref={plates} hidden aria-hidden="true">
        <GardenArt stage={0} />
        <GardenArt stage={stageFor(flowers)} />
        {chaptersArt.map(({ motif }) => (
          <Landscape key={motif} motif={motif} moving={false} />
        ))}
      </div>
      <div className="reelLayout">
        <div className="reelPreview">
          <canvas
            hidden={!busy}
            ref={canvas}
            width={720}
            height={1280}
            aria-label={ui("Creating the reel")}
          />
          {result ? (
            <video
              aria-label={ui("Finished family reel with embedded captions")}
              controls
              playsInline
              src={result.url}
            />
          ) : busy ? null : (
            <div className="reelCover">
              <span>{sample ? ui("Sample week") : ui("Our week")}</span>
              <strong>
                {week.total.toLocaleString("en-IN")} {ui("steps")}
              </strong>
            </div>
          )}
        </div>
        <div className="reelBody">
          <h2 id="reel-title">
            {result
              ? ui("Ready to watch")
              : busy
                ? ui("Drawing your week…")
                : ui("A week in your voice")}
          </h2>
          {result ? (
            <>
              <p>
                {ui("Play it here before you share. The video includes")}{" "}
                {sample
                  ? ui("a fictional AI voice and sample steps")
                  : ui("the original audio, captions and selected details")}
                . Anyone with a copy can keep it.
              </p>
              <a className="ink" href={result.url} download={result.file.name}>
                <Download size={18} />
                {ui("Download")}{" "}
                {result.file.type === "video/mp4" ? "MP4" : "WebM"}
              </a>
              {canShare && (
                <button
                  className="ink"
                  onClick={async () => {
                    try {
                      await navigator.share({ files: [result.file] });
                    } catch (e) {
                      if ((e as Error)?.name !== "AbortError")
                        warn("Use Download to save the video first.");
                    }
                  }}
                >
                  <Share2 size={17} />
                  {ui("Share video")}
                </button>
              )}
              <button
                className="reelBack"
                onClick={() => {
                  finish(null);
                  reset();
                }}
              >
                {ui("Make another reel")}
              </button>
            </>
          ) : busy ? (
            <>
              <p>
                {ui(
                  "Keep this tab open. Audio is included in the finished video.",
                )}
              </p>
              <progress
                aria-label={ui("Video progress")}
                max={100}
                value={progress}
              />
              <p role="status">
                {progress}
                {ui("% · Made on this device")}
              </p>
              <button className="reelBack" onClick={stop}>
                {ui("Cancel video")}
              </button>
            </>
          ) : (
            <>
              <div className="reelModes">
                {[true, false].map((v) => (
                  <button
                    key={String(v)}
                    aria-pressed={sample === v}
                    onClick={() => {
                      mode(v);
                      reset();
                    }}
                  >
                    {v ? ui("Sample") : ui("My week")}
                  </button>
                ))}
              </div>
              {sample ? (
                <>
                  <p>
                    {ui(
                      "Amma remembers picking jasmine by the river. Try a fictional week with a Tamil AI narrator.",
                    )}
                  </p>
                  <label>
                    {ui("Captions")}
                    <select
                      value={lang}
                      onChange={(e) => choose(e.target.value)}
                    >
                      {Object.entries(guides).map(([id, g]) => (
                        <option key={id} value={id}>
                          {g.native}
                        </option>
                      ))}
                    </select>
                  </label>
                </>
              ) : (
                <>
                  {!personal.length ? (
                    <p>
                      {ui(
                        "Save a captioned voice note in Record, or unlock a family note, then come back to make your reel.",
                      )}
                    </p>
                  ) : (
                    <>
                      {selected.map((id, i) =>
                        i === 0 || selected[0] ? (
                          <label key={i}>
                            {i
                              ? ui("Second voice note · optional")
                              : ui("Original voice note")}
                            <select
                              value={id}
                              onChange={(e) => {
                                pick(
                                  i
                                    ? [selected[0], e.target.value]
                                    : [e.target.value, ""],
                                );
                                translate(false);
                                reset();
                              }}
                            >
                              <option value="">
                                {i ? "Just one note" : "Choose a voice note"}
                              </option>
                              {personal
                                .filter((m) => !i || m.id !== selected[0])
                                .map((m) => (
                                  <option key={m.id} value={m.id}>
                                    {m.title} · {m.speaker}
                                  </option>
                                ))}
                            </select>
                          </label>
                        ) : null,
                      )}
                      {notes.length > 0 && (
                        <label>
                          {ui("Captions")}
                          <select
                            value={
                              translated && translatedOk
                                ? "translation"
                                : "original"
                            }
                            onChange={(e) => {
                              translate(e.target.value === "translation");
                              reset();
                            }}
                          >
                            <option value="original">
                              Original ·{" "}
                              {notes.map((m) => nameOf(m.locale)).join(" + ")}
                            </option>
                            {translatedOk && (
                              <option value="translation">
                                Saved translation
                              </option>
                            )}
                          </select>
                        </label>
                      )}
                      {partner && (
                        <label className="reelCheck">
                          <input
                            type="checkbox"
                            checked={include}
                            onChange={(e) => {
                              pair(e.target.checked);
                              reset();
                            }}
                          />
                          {ui("Include our combined totals and shared days")}
                        </label>
                      )}
                      {saved && (
                        <label className="reelCheck">
                          <input
                            type="checkbox"
                            checked={useLetter}
                            onChange={(e) => {
                              attach(e.target.checked);
                              reset();
                            }}
                          />
                          {ui("Use the question from my saved Sunday Letter")}
                        </label>
                      )}
                    </>
                  )}
                </>
              )}
              {(sample || notes.length > 0) && (
                <div className="reelQuestion">
                  <small>{ui("Closing question")}</small>
                  {question}
                </div>
              )}
              {!sample && notes.length > 0 && (
                <label className="reelCheck">
                  <input
                    type="checkbox"
                    checked={approved}
                    onChange={(e) => allow(e.target.checked)}
                  />
                  {ui(
                    "I have permission to include these voices, captions, question and step totals.",
                  )}
                </label>
              )}
              {type ? (
                <button className="ink" disabled={!ready} onClick={make}>
                  <Clapperboard size={18} />
                  {ui("Create video")}{" "}
                  {ready && duration <= 61 ? "· " + duration + "s" : ""}
                </button>
              ) : (
                <p role="status">
                  {ui(
                    "Video recording is unavailable here. Try a recent Safari or Chrome on your phone or computer.",
                  )}
                </p>
              )}
              <small>
                {ui("Portrait video · Created locally · No uploads")}
              </small>
            </>
          )}
          {error && <p role="alert">{ui(error)}</p>}
        </div>
      </div>
    </dialog>
  );
}

export default function Reel(props: Props) {
  const ui = useCopy();

  const [open, show] = useState(false);
  return (
    <>
      <button
        className="reelInvite"
        onClick={() => {
          props.quiet?.();
          show(true);
        }}
      >
        <span className="reelFrame" aria-hidden="true">
          <Film size={26} />
        </span>
        <span>
          <strong>{ui("Make a family reel")}</strong>
          <small>
            {ui("Your garden, a story walk and a letter for tomorrow.")}
          </small>
        </span>
        <ArrowRight size={21} />
      </button>
      {open && <ReelStudio {...props} onClose={() => show(false)} />}
    </>
  );
}
