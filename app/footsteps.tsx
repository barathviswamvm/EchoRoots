"use client";
import {storyById,storyFor} from "../lib/family-stories";
import { useCopy } from "./ui";

import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  AudioLines,
  Check,
  Footprints,
  LockKeyhole,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  X,
} from "lucide-react";
import type { Memory } from "../lib/archive";
import {
  markers,
  journeyChoices,
  illustratedRoute,
  isDemoStory,
  journeyProgress,
  checkStoryboard,
  motifs,
  textForJourney,
} from "../lib/journey.mjs";
import Proof, { operations, type ProofItem } from "./proof";
import { Landscape } from "./footsteps-landscape";
import "./footsteps.css";

type Props = {
  stories: Memory[];
  steps: number;
  demo: boolean;
  onClose: () => void;
  onWalk: () => void;
  active?: boolean;
  loading?: boolean;
  onPause?: () => void;
  notice?: string;
};
type Scene = { motif: string; title: string; cue: string };

function SourceVoice({ memory }: { memory: Memory }) {
  const ui = useCopy();

  const ref = useRef<HTMLAudioElement>(null);
  const [error, warn] = useState(false);
  const [playing, play] = useState(false);
  const [position, track] = useState(0);
  useEffect(() => {
    const p = ref.current!;
    const url = isDemoStory(memory)
      ? storyById(memory.id)?.audio || "/" + memory.id + ".wav"
      : URL.createObjectURL(memory.clip!);
    p.src = url;
    return () => {
      p.pause();
      p.removeAttribute("src");
      if (url.startsWith("blob:")) URL.revokeObjectURL(url);
    };
  }, [memory.id, memory.clip]);
  return (
    <div className="fjVoice">
      <audio
        ref={ref}
        preload="metadata"
        onPlay={() => play(true)}
        onPause={() => play(false)}
        onError={() => warn(true)}
        onEnded={() => track(0)}
        onTimeUpdate={(e) => {
          const p = e.currentTarget;
          if (p.duration && !p.ended) track(p.currentTime / p.duration);
        }}
      />
      <button
        className="fjMain"
        onClick={() => {
          const audio = ref.current!;
          if (!audio.paused) audio.pause();
          else {
            warn(false);
            audio.play().catch(() => warn(true));
          }
        }}
      >
        {playing ? <Pause size={18} /> : <Play size={18} />}{" "}
        {playing ? ui("Pause recording") : ui("Play original recording")}
        <span className="fjWave" aria-hidden="true">
          {Array.from({ length: 21 }, (_, i) => (
            <i
              key={i}
              style={{
                height:
                  4 + 18 * Math.abs(Math.sin(i * 8.3) * Math.cos(i * 0.75)),
                background: i < position * 21 ? "#ffba65" : "#fcf9eb",
              }}
            />
          ))}
        </span>
      </button>
      {error && (
        <p role="alert">
          {ui("Couldn’t load the recording. Reopen this walk to retry.")}
        </p>
      )}
      <details>
        <summary>{ui("Read along")}</summary>
        <p lang={memory.locale}>{memory.transcript}</p>
        {memory.translated && <p>{memory.translated}</p>}
      </details>
    </div>
  );
}

function Walk({
  memory,
  props,
  preview,
  goPreview,
}: {
  memory: Memory;
  props: Props;
  preview: boolean;
  goPreview: (on: boolean) => void;
}) {
  const ui = useCopy();

  const { steps, active, loading, onWalk, onPause, notice } = props;
  const [manual, seek] = useState(0);
  const [running, start] = useState(false);
  const [route, storyboard] = useState<Scene[] | null>(null);
  const [proof, measured] = useState<ProofItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, warn] = useState("");
  const [consent, allow] = useState(false);
  const [chapter, browse] = useState<number | null>(null);
  const controller = useRef<AbortController | null>(null);
  const progress = journeyProgress(preview ? manual : steps);
  const milestone = progress.index;
  // Checkpoints are equally spaced on screen, but their step intervals vary.
  const fraction = progress.complete
    ? 0
    : (progress.steps - markers[milestone]) /
      (markers[milestone + 1] - markers[milestone]);
  const visible = chapter === null ? milestone : Math.min(chapter, milestone);
  const boards: Scene[] = [
    {
      motif: "village",
      title: "The first step",
      cue: "Set out together. Three scenes open along the way.",
    },
    ...(route || illustratedRoute(memory)),
    {
      motif: "home",
      title: "You’re here together",
      cue:
        memory.speaker +
        " · " +
        (isDemoStory(memory)
          ? ui("Fictional voice")
          : "Original voice note"),
    },
  ];
  const stage = boards[visible];
  useEffect(() => () => controller.current?.abort(), []);
  useEffect(() => browse(null), [milestone]);
  useEffect(() => {
    if (!running) return;
    const tick = setInterval(() => {
      if (!document.hidden) seek((v) => Math.min(500, v + 5));
    }, 155);
    return () => clearInterval(tick);
  }, [running]);
  useEffect(() => {
    if (manual === 500) start(false);
  }, [manual]);
  async function imagine() {
    if (busy || !consent) return;
    setBusy(true);
    warn("");
    const ctrl = new AbortController();
    controller.current = ctrl;
    try {
      const res = await fetch("/api/journey", {
        method: "POST",
        signal: ctrl.signal,
        headers: {
          "Content-Type": "application/json",
          "x-echo-request": "story",
        },
        body: JSON.stringify({ text: textForJourney(memory), consent: true }),
      });
      const data = await res.json();
      if (!res.ok || !checkStoryboard(data.scenes)) throw new Error();
      storyboard(
        data.scenes.map(
          ({ motif, cue }: { motif: keyof typeof motifs; cue: string }) => ({
            motif,
            cue,
            title: motifs[motif][0],
          }),
        ),
      );
      measured(operations(res));
      browse(null);
    } catch {
      if (!ctrl.signal.aborted)
        warn(
          "Sarvam couldn’t make a new route. You can still walk the local one.",
        );
    } finally {
      if (!ctrl.signal.aborted) setBusy(false);
    }
  }
  const complete = visible === 4;
  return (
    <>
      <div className="fjPicture">
        <Landscape
          key={stage.motif + visible}
          motif={stage.motif}
          moving={!!(preview ? running : active) && !progress.complete}
        />
        <span className={preview ? "fjPreviewBadge" : undefined}>
          <Footprints size={16} />
          {progress.steps} / 500 {preview ? ui("· Preview") : ui("steps")}
        </span>
      </div>
      <div className="fjInner">
        <div className="fjStops" aria-label={ui("Memory milestones")}>
          <span className="fjTrack">
            <i style={{ width: (milestone + fraction) * 25 + "%" }} />
          </span>
          {markers.map((count, i) => (
            <button
              key={count}
              aria-current={visible === i ? "step" : undefined}
              disabled={!preview && i > milestone}
              aria-label={
                count +
                ui(" steps") +
                (preview || i <= milestone
                  ? " · " + ui(boards[i].title)
                  : ui(" · Locked"))
              }
              onClick={() => {
                start(false);
                if (preview) {
                  browse(null);
                  seek(count);
                } else browse(i);
              }}
            >
              <span>
                {i === visible ? (
                  i === 4 ? (
                    <AudioLines size={15} />
                  ) : (
                    <Footprints size={15} />
                  )
                ) : i <= milestone ? (
                  <Check size={14} />
                ) : i === 4 ? (
                  <LockKeyhole size={12} />
                ) : (
                  <i />
                )}
              </span>
              {count}
            </button>
          ))}
        </div>
        <div
          className="fjText"
          aria-live="polite"
          aria-atomic="true"
          key={visible}
        >
          <small>
            {complete
              ? preview
                ? ui("Sample voice unlocked")
                : ui("Voice unlocked")
              : visible === 0
                ? ui("Setting out")
                : ui("Scene ") + visible + ui(" of 3")}
            {!complete &&
              visible > 0 &&
              (route ? ui(" · Sarvam 105B") : ui(" · Illustrated"))}
          </small>
          <h3>{ui(stage.title)}</h3>
          <p>{ui(stage.cue)}</p>
        </div>
        {complete ? (
          <SourceVoice memory={memory} />
        ) : preview ? (
          <div className="fjControls">
            <button className="fjMain" onClick={() => start(!running)}>
              {running ? <Pause size={18} /> : <Play size={18} />}
              {running
                ? ui("Pause preview")
                : manual
                  ? ui("Resume preview")
                  : ui("Play preview")}
            </button>
            <button
              className="fjAlt"
              onClick={() => {
                start(false);
                seek(markers[milestone + 1]);
              }}
            >
              {ui("Next scene")} <ArrowRight size={15} />
            </button>
          </div>
        ) : chapter !== null && chapter !== milestone ? (
          <button className="fjMain" onClick={() => browse(null)}>
            {ui("Return to my walk")} <ArrowRight size={17} />
          </button>
        ) : (
          <button
            className="fjMain"
            disabled={loading}
            onClick={active ? onPause : onWalk}
          >
            {active ? <Pause size={18} /> : <Footprints size={18} />}{" "}
            {loading
              ? ui("Connecting…")
              : active
                ? ui("Pause walk")
                : progress.steps
                  ? ui("Resume walk")
                  : ui("Start walking")}{" "}
            <em>
              {progress.remaining} {ui("to next stop")}
            </em>
          </button>
        )}
        {!preview && notice && <p role="status">{ui(notice)}</p>}
        <div className="fjLinks">
          {preview && complete && (
            <button
              onClick={() => {
                seek(0);
                start(false);
              }}
            >
              <RotateCcw size={15} /> {ui("Replay")}
            </button>
          )}
          {complete && active && !preview && onPause ? (
            <button onClick={onPause}>
              <Pause size={15} /> {ui("Pause walk")}
            </button>
          ) : (
            <span>
              {preview
                ? ui("Sample steps only")
                : active
                  ? ui("Keep the screen on")
                  : ui("Today’s steps count")}
            </span>
          )}
          {!props.demo && (
            <button
              onClick={() => {
                if (!preview && active) onPause?.();
                goPreview(!preview);
              }}
            >
              {preview ? ui("My walk") : ui("Try a preview")}
              <ArrowRight size={15} />
            </button>
          )}
        </div>
        <details className="fjAI">
          <summary>
            <Sparkles size={15} />{" "}
            {route
              ? ui("Your Sarvam storyboard")
              : ui("Personalize with Sarvam")}
          </summary>
          {route ? (
            <>
              <p>
                {ui(
                  "Three illustrated stops inspired by the story. The recording is unchanged.",
                )}
              </p>
              <Proof items={proof} />
              <button
                onClick={() => {
                  storyboard(null);
                  allow(false);
                }}
              >
                {ui("Use local scenes")}
              </button>
            </>
          ) : (
            <>
              <p>
                {ui(
                  "The local route uses story keywords. Sarvam 105B can choose scenes and write prompts just for this walk. Scenes are imagined.",
                )}
              </p>
              <label>
                <input
                  type="checkbox"
                  checked={consent}
                  disabled={busy}
                  onChange={(e) => allow(e.target.checked)}
                />
                {ui(
                  "Share only this story’s text with Sarvam. I have permission.",
                )}
              </label>
              <button
                className="fjAlt"
                onClick={imagine}
                disabled={busy || !consent}
              >
                {busy ? ui("Drawing…") : ui("Make my storyboard")}
              </button>
              {error && <p role="alert">{ui(error)}</p>}
            </>
          )}
        </details>
      </div>
    </>
  );
}

export default function Footsteps(props: Props) {
  const ui = useCopy();

  const ref = useRef<HTMLDialogElement>(null);
  const [preview, simulate] = useState(props.demo);
  const [id, choose] = useState("");
  const isPreview = preview || props.demo;
  const choices: Memory[] = journeyChoices(props.stories, isPreview);
  const memory = choices.find((m) => m.id === id) || choices[0];
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="fjJourney"
      aria-labelledby="fjTitle"
      onCancel={props.onClose}
    >
      <div className="fjHead">
        <h2 id="fjTitle">{ui("Walk in her footsteps")}</h2>
        <button aria-label={ui("Close footsteps")} onClick={props.onClose}>
          <X size={20} />
        </button>
      </div>
      {memory ? (
        <>
          <select
            value={memory.id}
            aria-label={ui("Memory for this walk")}
            onChange={(e) => choose(e.target.value)}
          >
            {choices.map((m) => (
              <option key={m.id} value={m.id}>
                {m.title} · {m.speaker}
                {isDemoStory(m) ? " (AI sample)" : ""}
              </option>
            ))}
          </select>
          <Walk
            key={String(isPreview) + ":" + memory.id}
            props={props}
            memory={memory}
            preview={isPreview}
            goPreview={(on) => {
              simulate(on);
              choose("");
              ref.current?.scrollTo(0, 0);
            }}
          />
        </>
      ) : (
        <p>{ui("Save a voice note first, then come back to walk.")}</p>
      )}
    </dialog>
  );
}
