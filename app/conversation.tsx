"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowRightLeft,
  AudioLines,
  ChevronDown,
  Download,
  FileAudio,
  Languages,
  LoaderCircle,
  Mic,
  Reply,
  Square,
  X,
} from "lucide-react";
import { guides } from "../lib/guides";
import { list, type Memory } from "../lib/archive";
import { storyFor } from "../lib/family-stories";
import { captureQuestion, type MicStatus } from "../lib/question";
import { wave } from "../lib/audio";
import { readQuestion } from "../lib/answer-request.mjs";
import labels from "../lib/conversation-copy.json";
import { useCopy } from "./ui";
import Proof, { operations, type ProofItem } from "./proof";
import s from "./conversation.module.css";

function fileName(blob: Blob) {
  if (blob instanceof File) return blob.name;
  const ext = blob.type.split(";")[0].split("/")[1];
  return (
    "walk-voice." +
    (ext === "mp4" ? "m4a" : /^[a-z0-9]+$/i.test(ext) ? ext : "wav")
  );
}

const text = (language: string) =>
  labels[language as keyof typeof labels] ?? labels.en;
export function conversationTitle(language: string) {
  return text(language).title;
}
type Turn = {
  from: string;
  to: string;
  recording?: Blob;
  translated: string;
  question?: string;
};
type Word = { text: string; start: number; end: number };
type Input = "sample" | "private";

function useRecording(blob?: Blob) {
  const [url, setURL] = useState("");
  useEffect(() => {
    if (!blob) {
      setURL("");
      return;
    }
    const next = URL.createObjectURL(blob);
    setURL(next);
    return () => URL.revokeObjectURL(next);
  }, [blob]);
  return blob ? url : "";
}

function LastTurn({ item, label }: { item: Turn; label: string }) {
  const url = useRecording(item.recording);
  return (
    <details className={s.last}>
      <summary>
        {label} · {guides[item.from].native} → {guides[item.to].native}
      </summary>
      <div lang={item.to}>{item.translated}</div>
      <audio
        controls
        preload="none"
        aria-label={label}
        src={item.recording ? url || undefined : storyFor(item.from)?.audio}
      />
    </details>
  );
}

export default function Conversation({ language }: { language: string }) {
  const w = text(language),
    ui = useCopy();
  const [from, setFrom] = useState(language === "ta" ? "hi" : "ta");
  const [to, setTo] = useState(language === "en" ? "hi" : language);
  const [mode, choose] = useState<Input>("sample");
  const [clip, attach] = useState<Blob>();
  // Playback and upload use the 16 kHz WAV needed for word offsets. The
  // download retains the exact selected file or microphone capture.
  const [original, keep] = useState<Blob>();
  const originalURL = useRecording(original);
  const [consent, agree] = useState(false);
  const [saved, setSaved] = useState<Memory[]>([]);
  const [picked, setPicked] = useState("");
  const [last, setLast] = useState<Turn>();
  const [turn, setTurn] = useState<Turn>();
  const [transcript, write] = useState("");
  const [words, times] = useState<Word[]>([]);
  const [proof, setProof] = useState<ProofItem[]>([]);
  const [problem, warn] = useState("");
  const [stage, stageTo] = useState<
    "mic" | "speech" | "translation" | "decode" | null
  >(null);
  const [mic, micTo] = useState<MicStatus>();
  const [time, at] = useState(-1);
  const controller = useRef<AbortController | null>(null);
  const player = useRef<HTMLAudioElement>(null),
    box = useRef<HTMLElement>(null),
    upload = useRef<HTMLInputElement>(null);
  const url = useRecording(clip);
  const demo = mode === "sample",
    busy = !!stage;
  const source = demo ? storyFor(from)?.audio : url;

  useEffect(() => {
    const current = box.current;
    function stopMedia() {
      current?.querySelectorAll("audio").forEach((a) => a.pause());
    }
    function hidden() {
      if (!document.hidden) return;
      stopMedia();
      if (current?.dataset.mic === "true") cancel();
    }
    document.addEventListener("visibilitychange", hidden);
    return () => {
      controller.current?.abort();
      document.removeEventListener("visibilitychange", hidden);
      stopMedia();
    };
  }, []);
  useEffect(() => {
    if (mode === "sample") {
      setSaved([]);
      return;
    }
    let valid = true;
    void list()
      .then((items) => {
        if (valid) setSaved(items.filter((m) => m.clip).slice(0, 20));
      })
      .catch(() => {});
    return () => {
      valid = false;
    };
  }, [mode]);

  function cancel() {
    controller.current?.abort();
    controller.current = null;
    micTo(undefined);
    stageTo(null);
  }
  function clean() {
    cancel();
    warn("");
    write("");
    times([]);
    setProof([]);
    setTurn(undefined);
    agree(false);
    at(-1);
    player.current?.pause();
  }
  function input(m: Input) {
    clean();
    attach(undefined);
    keep(undefined);
    setPicked("");
    choose(m);
  }
  function langs(a: string, b: string) {
    clean();
    setFrom(a);
    setTo(b);
  }
  function reply() {
    setLast(turn);
    input("private");
    setFrom(to);
    setTo(from);
    box.current?.scrollIntoView({ block: "start" });
  }
  function begin() {
    clean();
    const c = new AbortController();
    controller.current = c;
    return c;
  }
  async function prepare(blob: Blob, c: AbortController) {
    stageTo("decode");
    if (blob instanceof File && blob.type && !blob.type.startsWith("audio/"))
      throw new Error("Audio only");
    const normalized = await wave(blob);
    c.signal.throwIfAborted();
    keep(blob);
    attach(normalized);
  }
  async function record() {
    if (controller.current) return;
    const c = begin();
    stageTo("mic");
    let context: AudioContext | undefined;
    box.current?.querySelectorAll("audio").forEach((a) => a.pause());
    try {
      context = new AudioContext();
      await context.resume();
      c.signal.throwIfAborted();
      const capture = await captureQuestion(context, c.signal, micTo);
      c.signal.throwIfAborted();
      micTo(undefined);
      await prepare(capture, c);
    } catch {
      if (!c.signal.aborted)
        warn(
          ui("Couldn’t record. Allow the microphone or upload a voice note."),
        );
    } finally {
      if (controller.current === c) cancel();
      if (context) void context.close().catch(() => {});
    }
  }
  async function add(file: Blob) {
    const c = begin();
    try {
      await prepare(file, c);
    } catch {
      if (!c.signal.aborted) warn(w.short);
    } finally {
      if (controller.current === c) cancel();
    }
  }
  async function run() {
    if (controller.current || (!demo && (!clip || !consent)) || from === to)
      return;
    const c = new AbortController();
    controller.current = c;
    const { signal } = c;
    warn("");
    setProof([]);
    write("");
    times([]);
    setTurn(undefined);
    try {
      stageTo("speech");
      let wav = clip;
      if (demo) {
        const r = await fetch(storyFor(from)!.audio, { signal });
        if (!r.ok) throw Error();
        wav = await r.blob();
      }
      if (!wav) throw Error();
      const first = await readQuestion(
        "/api/transcribe?locale=" + from + "-IN",
        wav,
        "audio/wav",
        signal,
        30000,
      );
      signal.throwIfAborted();
      if (!first.response.ok || !first.data?.transcript) throw Error();
      write(first.data.transcript);
      times(first.data.words || []);
      const before = operations(first.response);
      setProof(before);
      stageTo("translation");
      const result = await readQuestion(
        "/api/conversation",
        JSON.stringify({
          from,
          to,
          transcript: first.data.transcript,
          consent: demo || consent,
        }),
        "application/json",
        signal,
        26000,
      );
      signal.throwIfAborted();
      if (!result.response.ok || !result.data?.translated) throw Error();
      setTurn({
        from,
        to,
        translated: result.data.translated,
        question: result.data.question,
        recording: clip,
      });
      setProof([...before, ...operations(result.response)]);
    } catch {
      if (!signal.aborted)
        warn(
          ui(
            "Could not complete this. Check microphone, storage or connection and try again.",
          ),
        );
    } finally {
      if (controller.current === c) cancel();
    }
  }
  function pick(savedId: string) {
    const m = saved.find((v) => v.id === savedId);
    input("private");
    if (!m?.clip) return;
    const code = m.locale.slice(0, 2);
    if (guides[code]) langs(code, to === code ? from : to);
    setPicked(m.id);
    void add(m.clip);
  }
  function seek(w: Word) {
    const a = player.current;
    if (!a) return;
    a.currentTime = w.start;
    void a.play().catch(() => warn(ui("Please try again.")));
  }
  function selector(first: boolean) {
    const code = first ? from : to;
    return (
      <label className={s.select}>
        {first ? w.from : w.to}
        <span>
          <select
            disabled={busy}
            data-testid={first ? "conversation-from" : "conversation-to"}
            value={code}
            onChange={(e) => {
              const next = e.target.value;
              if (first) langs(next, next === to ? from : to);
              else langs(next === from ? to : from, next);
            }}
          >
            {Object.entries(guides).map(([k, v]) => (
              <option key={k} value={k} lang={k}>
                {v.native}
              </option>
            ))}
          </select>
          <ChevronDown size={15} />
        </span>
      </label>
    );
  }
  const phase =
    stage === "speech"
      ? ui("Transcribing with Saaras")
      : stage === "translation"
        ? ui("Translating and finding a question")
        : stage === "decode"
          ? ui("Preparing your clip")
          : ui("Waiting for your microphone");
  return (
    <section
      data-testid="conversation"
      data-mic={stage === "mic"}
      ref={box}
      lang={language}
      className={s.panel}
      onPlayCapture={(e) =>
        box.current?.querySelectorAll("audio").forEach((a) => {
          if (a !== e.target) a.pause();
        })
      }
    >
      <div className={s.heading}>
        <Languages size={28} />
        <div>
          <h2>{w.title}</h2>
          <p>{w.intro}</p>
        </div>
      </div>
      {last && <LastTurn item={last} label={w.previous} />}
      <div className={s.tabs}>
        <button
          type="button"
          disabled={busy}
          aria-pressed={demo}
          onClick={() => {
            if (!demo) input("sample");
          }}
        >
          {ui("AI sample")}
        </button>
        <button
          type="button"
          disabled={busy}
          aria-pressed={!demo}
          onClick={() => {
            if (demo) input("private");
          }}
        >
          {w.try}
        </button>
      </div>
      <div className={s.languages}>
        {selector(true)}
        <button
          type="button"
          data-testid="conversation-switch"
          disabled={busy}
          aria-label={w.swap}
          onClick={() => langs(to, from)}
        >
          <ArrowRightLeft size={18} />
        </button>
        {selector(false)}
      </div>
      {!demo && !clip && !busy && (
        <div className={s.input}>
          <button
            type="button"
            data-testid="conversation-record"
            onClick={record}
          >
            <Mic size={17} />
            {ui("Start recording")}
          </button>
          <button type="button" onClick={() => upload.current?.click()}>
            <FileAudio size={17} />
            {ui("Upload audio")}
          </button>
          <input
            type="file"
            hidden
            ref={upload}
            accept="audio/*"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) void add(file);
            }}
          />
          {saved.length > 0 && (
            <select
              aria-label={ui("Choose memory")}
              value={picked}
              onChange={(e) => pick(e.target.value)}
            >
              <option value="">{ui("Choose memory")}</option>
              {saved.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title}
                </option>
              ))}
            </select>
          )}
          <small>{w.short}</small>
        </div>
      )}
      {source && (
        <div className={s.source}>
          <div className={s.line}>
            <AudioLines size={17} />
            <b>
              {ui("Original")} · {guides[from].native}
            </b>
            {demo ? (
              <small>
                {ui("AI sample")} · {Math.ceil(storyFor(from)?.seconds || 0)}s
              </small>
            ) : (
              <button
                type="button"
                aria-label={ui("Discard")}
                disabled={busy}
                onClick={() => input("private")}
              >
                <X size={17} />
              </button>
            )}
          </div>
          <audio
            ref={player}
            data-testid="conversation-original"
            controls
            preload="metadata"
            src={source}
            aria-label={ui("Source recording")}
            onTimeUpdate={(e) => at(e.currentTarget.currentTime)}
          />
          {!demo && original && originalURL && (
            <a href={originalURL} download={fileName(original)}>
              <Download size={14} />
              {w.download}
            </a>
          )}
        </div>
      )}
      {!demo && clip && !turn && (
        <label className={s.consent}>
          <input
            data-testid="conversation-consent"
            type="checkbox"
            checked={consent}
            disabled={busy}
            onChange={(e) => agree(e.target.checked)}
          />
          {w.private}
        </label>
      )}
      {busy ? (
        <div className={s.working}>
          {mic ? (
            <button type="button" className={s.action} onClick={mic.finish}>
              <Square size={15} />
              {ui("Stop recording")} · {mic.elapsed}s
            </button>
          ) : (
            <span role="status">
              <LoaderCircle size={19} />
              {phase}
            </span>
          )}
          <button type="button" onClick={cancel}>
            {ui("Cancel")}
          </button>
        </div>
      ) : (
        !turn &&
        (demo || !!clip) && (
          <button
            className={s.action}
            data-testid="conversation-run"
            type="button"
            disabled={!demo && !consent}
            onClick={run}
          >
            <Languages size={19} />
            {demo ? w.live : ui("Translate & suggest a question")}
          </button>
        )
      )}
      {problem && <p role="alert">{problem}</p>}
      {demo && !turn && !busy && !problem && (
        <small className={s.explain} lang="en">
          Saaras → Mayura → Sarvam 105B
        </small>
      )}
      {proof.length > 0 && (
        <div className={s.proof} data-testid="conversation-timings">
          {proof.map((p) => (
            <span key={p.service}>
              {p.service} <b>{(p.ms / 1000).toFixed(2)}s</b>
            </span>
          ))}
        </div>
      )}
      {turn && (
        <div className={s.result} aria-live="polite">
          <b>
            {ui("translation")} · {guides[to].native}
          </b>
          <p lang={to} data-testid="conversation-translated">
            {turn.translated}
          </p>
          {turn.question && (
            <div>
              <Reply size={16} />
              <span lang={to} data-testid="conversation-question">
                {turn.question}
              </span>
            </div>
          )}
          {turn.question && <small>{ui("Review AI suggestions first.")}</small>}
        </div>
      )}
      {turn && (
        <button
          data-testid="conversation-reply"
          className={s.action}
          type="button"
          onClick={reply}
        >
          <ArrowRightLeft size={18} />
          {w.reply} · {guides[to].native}
        </button>
      )}
      {transcript && (
        <div className={s.words}>
          <b>
            {ui("Transcript")} · {guides[from].native}
          </b>
          {words.length ? (
            <>
              <small>{w.tap}</small>
              <div lang={from}>
                {words.map((w, i) => (
                  <button
                    key={i}
                    type="button"
                    aria-current={
                      w.start <= time && time < w.end ? "true" : undefined
                    }
                    onClick={() => seek(w)}
                  >
                    {w.text}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <p lang={from}>{transcript}</p>
          )}
        </div>
      )}
      {proof.length > 0 && <Proof items={proof} />}
      {!busy && (last || turn || clip) && (
        <button
          type="button"
          className={s.reset}
          onClick={() => {
            setLast(undefined);
            input("sample");
          }}
        >
          {w.clear}
        </button>
      )}
    </section>
  );
}
