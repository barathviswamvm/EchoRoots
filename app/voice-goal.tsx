"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Footprints, LoaderCircle, Mic, Square, Volume2 } from "lucide-react";
import { captureQuestion, type MicStatus } from "../lib/question";
import { wave } from "../lib/audio";
import { readQuestion } from "../lib/answer-request.mjs";
import { playReply } from "../lib/conversation";
import { validGoal } from "../lib/fitness.mjs";
import { goalSpeech } from "../lib/voice-goal.mjs";
import labels from "../lib/voice-goal-copy.json";
import { useLanguage } from "./ui";
import { operations, type ProofItem } from "./proof";
import s from "./voice-goal.module.css";

type Props = {
  draft: string;
  onDraft: (value: string) => void;
  locale?: string;
  example?: string;
  onReview?: (text: string, sample: boolean) => void;
  reset?: () => void;
};
type Stage = "idle" | "open" | "mic" | "decode" | "read";

export default function VoiceGoal(props: Props) {
  const { language } = useLanguage();
  return <GoalCommand key={props.locale || language} {...props} />;
}

// The parent form owns the only save action. Speech can replace the visible
// draft, never the saved goal, the step counter or the current workout.
function GoalCommand({
  draft,
  onDraft,
  locale,
  example,
  onReview,
  reset,
}: Props) {
  const { language: current, copy: ui } = useLanguage();
  const language = locale || current;
  const w = labels[language as keyof typeof labels] || labels.en;
  const [stage, set] = useState<Stage>("idle");
  const [error, warn] = useState("");
  const [review, show] = useState<{ text: string; sample: boolean } | null>(
    null,
  );
  const [mic, listen] = useState<MicStatus>();
  const [proof, mark] = useState<ProofItem[]>([]);
  const pending = useRef<AbortController | null>(null);
  const draftAtStart = useRef(draft);
  const valid = validGoal(Number(draft));
  const busy = stage !== "idle";
  const cancel = useCallback(() => {
    pending.current?.abort();
    pending.current = null;
    set("idle");
    listen(undefined);
  }, []);
  useEffect(() => {
    const hide = () => {
      if (document.hidden) cancel();
    };
    document.addEventListener("visibilitychange", hide);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      pending.current?.abort();
    };
  }, [cancel]);
  useEffect(() => {
    // Manual edits or presets always win over outstanding recognition or playback.
    if (draft === draftAtStart.current) return;
    cancel();
    draftAtStart.current = draft;
    show(null);
    warn("");
    mark([]);
  }, [draft, cancel]);

  async function run(action: "record" | "sample" | "listen") {
    if (pending.current || document.hidden) return;
    const c = new AbortController();
    const signal = c.signal;
    pending.current = c;
    draftAtStart.current = draft;
    warn("");
    mark([]);
    if (action !== "listen") {
      show(null);
      reset?.();
    }
    let fallback = action === "record" ? w.noMic : w.silent;
    let context: AudioContext | undefined;
    let before: ProofItem[] = [];
    try {
      set(action === "record" ? "open" : "read");
      document
        .querySelectorAll("main audio, main video")
        .forEach((el) => (el as HTMLMediaElement).pause());
      context = new AudioContext();
      void context.resume().catch(() => {});
      let goal = Number(draft);
      if (action === "record") {
        const recording = await captureQuestion(context, signal, (status) => {
          set("mic");
          listen(status);
          fallback = w.unclear;
        });
        listen(undefined);
        set("decode");
        const wav = await wave(recording);
        signal.throwIfAborted();
        const { response, data } = await readQuestion(
          "/api/voice-goal?language=" + encodeURIComponent(language),
          wav,
          "audio/wav",
          signal,
          39000,
        );
        signal.throwIfAborted();
        if (!response.ok) throw Error();
        before = operations(response);
        mark(before);
        goal = data?.goal;
        if (!validGoal(goal) || typeof data.transcript !== "string")
          throw Error();
        show({ text: data.transcript, sample: false });
        onReview?.(data.transcript, false);
      } else if (action === "sample") {
        goal = example ? 500 : 1000;
        show({ text: example || w.phrase, sample: true });
        onReview?.(example || w.phrase, true);
      }
      if (!validGoal(goal)) return;
      if (action !== "listen") {
        draftAtStart.current = String(goal);
        onDraft(String(goal));
      }
      set("read");
      fallback = w.silent;
      const audio = await fetch("/api/voice-goal", {
        method: "POST",
        signal,
        headers: {
          "Content-Type": "application/json",
          "x-echo-request": "story",
        },
        body: JSON.stringify({ language, goal }),
      });
      if (!audio.ok) throw Error();
      signal.throwIfAborted();
      mark([...before, ...operations(audio)]);
      await playReply(context, await audio.blob(), signal);
    } catch {
      if (!signal.aborted) warn(fallback);
    } finally {
      if (pending.current === c) cancel();
      if (context) void context.close().catch(() => {});
    }
  }
  return (
    <section
      className={s.wrap}
      lang={language}
      data-voice-goal=""
      data-voice-stage={stage}
    >
      <div className={s.actions}>
        {busy ? (
          <>
            {stage === "mic" ? (
              <button
                type="button"
                className={s.capture}
                data-voice-action="finish"
                disabled={!mic || mic.elapsed < 1}
                onClick={() => mic?.finish()}
              >
                <Square size={14} fill="currentColor" />
                {ui("Stop recording")} · {mic?.elapsed ?? 0}
              </button>
            ) : (
              <span role="status" className={s.progress}>
                {stage === "read" ? (
                  <Volume2 size={18} />
                ) : (
                  <LoaderCircle size={18} className={s.spinner} />
                )}
                {stage === "read"
                  ? "Bulbul"
                  : stage === "open"
                    ? ui("Listening…")
                    : "Saaras"}
              </span>
            )}
            <button
              type="button"
              className={s.aux}
              data-voice-action="cancel"
              onClick={cancel}
            >
              {ui(stage === "read" ? "Stop" : "Cancel")}
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              className={s.speak}
              data-voice-action="record"
              onClick={() => run("record")}
            >
              <Mic size={17} />
              {review ? ui("Try again") : w.record}
            </button>
            {review && valid ? (
              <button
                type="button"
                className={s.aux}
                data-voice-action="listen"
                onClick={() => run("listen")}
              >
                <Volume2 size={16} />
                {ui("Listen")}
              </button>
            ) : (
              <button
                type="button"
                className={s.aux}
                data-voice-action="sample"
                onClick={() => run("sample")}
              >
                {w.sample}
              </button>
            )}
          </>
        )}
      </div>
      {stage === "mic" && (
        <div className={s.level} aria-hidden="true">
          <div
            style={{
              transform: "scaleX(" + Math.max(0.04, mic?.level || 0) + ")",
            }}
          />
        </div>
      )}
      {review ? (
        <div data-voice-review="" aria-live="polite" className={s.review}>
          <span>
            {review.sample ? w.sample + " · " : ""}“{review.text}”
          </span>
          <strong>{goalSpeech(language, Number(draft))}</strong>
          <small>
            {example && review.sample
              ? ui("Simulated steps · Nothing saved")
              : w.check}
          </small>
        </div>
      ) : (
        <>
          <div className={s.example}>“{example || w.phrase}”</div>
          <small>{w.notice}</small>
        </>
      )}
      {!review && valid && (
        <button
          className={s.hear}
          type="button"
          data-voice-action="listen"
          onClick={() => run("listen")}
          disabled={busy}
          aria-label={
            ui("Listen") + " · " + goalSpeech(language, Number(draft))
          }
        >
          <Footprints size={16} />
          <span>{goalSpeech(language, Number(draft))}</span>
          <Volume2 size={17} />
        </button>
      )}
      {error && (
        <small className={s.error} role="alert">
          {error}
        </small>
      )}
      {proof.length > 0 && (
        <div className={s.proof}>
          {proof.map(({ service, ms }) => (
            <span key={service}>
              {service} {(ms / 1000).toFixed(1)}s
            </span>
          ))}
        </div>
      )}
    </section>
  );
}
