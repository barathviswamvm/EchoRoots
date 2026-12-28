"use client";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CirclePlay,
  Footprints,
  LockKeyhole,
  Mail,
  MailOpen,
  Mic,
  Square,
  Trash2,
} from "lucide-react";
import { captureQuestion, QuietMic, type MicStatus } from "../lib/question";
import { wave } from "../lib/audio";
import { dayKey } from "../lib/walk.mjs";
import { dateAt } from "../lib/seven-days.mjs";
import { goalSpeech, canonicalCommand } from "../lib/voice-goal.mjs";
import { storyFor } from "../lib/family-stories";
import { futureStatus, futurePlan } from "../lib/future-self.mjs";
import {
  watchNotes,
  readNote,
  putNote,
  eraseNote,
  type FutureNote,
} from "../lib/future-store";
import copy from "../lib/future-copy.json";
import { useLanguage } from "./ui";
import VoiceGoal from "./voice-goal";
import type useWalk from "./use-walk";
import s from "./future-self.module.css";

type Walk = ReturnType<typeof useWalk>;
type Props = { walk: Walk; goal: number; back: () => void; covered?: boolean };
const labels = (code: string) => copy[code as keyof typeof copy] || copy.en;
export const futureTitle = (code: string) => labels(code).title;
const calendar = (code: string, date: string) =>
  new Date(date + "T12:00:00").toLocaleDateString(code + "-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

function useNote() {
  const [note, show] = useState<FutureNote | null>();
  const [failed, fail] = useState(false);
  useEffect(() => {
    let serial = 0;
    const refresh = () => {
      const check = ++serial;
      void readNote()
        .then((value) => {
          if (serial === check) {
            show(value);
            fail(false);
          }
        })
        .catch(() => {
          if (serial === check) fail(true);
        });
    };
    refresh();
    const stop = watchNotes(refresh);
    return () => {
      serial++;
      stop();
    };
  }, []);
  return { note, failed };
}

export function FutureReminder({
  walk,
  open,
}: {
  walk: Walk;
  open: () => void;
}) {
  const { language, copy: ui } = useLanguage();
  const t = labels(language);
  const { note } = useNote();
  const status = futureStatus(note, walk.today, walk.days, walk.demo);
  if (!note || !status) return null;
  return (
    <button
      type="button"
      className={s.reminder}
      onClick={open}
      data-future-reminder=""
    >
      {status.earned ? <MailOpen /> : <Mail />}
      <span>
        {status.earned ? t.ready : t.sealed}
        <small>
          {calendar(language, note.date)} ·{" "}
          {status.half.toLocaleString(language + "-IN")} {ui("steps")}
        </small>
      </span>
      <ArrowRight size={19} />
    </button>
  );
}

function Player({ audio, covered }: { audio: Blob; covered?: boolean }) {
  const ref = useRef<HTMLAudioElement>(null);
  const { copy: ui } = useLanguage();
  useEffect(() => {
    const el = ref.current!;
    const url = URL.createObjectURL(audio);
    el.src = url;
    const quiet = () => {
      if (document.hidden) el.pause();
    };
    document.addEventListener("visibilitychange", quiet);
    return () => {
      document.removeEventListener("visibilitychange", quiet);
      el.pause();
      el.removeAttribute("src");
      URL.revokeObjectURL(url);
    };
  }, [audio]);
  useEffect(() => {
    if (covered) ref.current?.pause();
  }, [covered]);
  return (
    <audio
      ref={ref}
      controls
      controlsList="nodownload"
      aria-label={ui("Play original recording")}
      className={s.player}
    />
  );
}

function Example() {
  const { language, copy: ui } = useLanguage();
  const sample = storyFor(language)!;
  const [played, set] = useState(false);
  const audio = useRef<HTMLAudioElement>(null);
  return (
    <div data-future-example="" className={s.stack}>
      <small>
        {ui("Simulated steps · Nothing saved")} {ui("· Fictional sample")}
      </small>
      <div className={s.progress}>
        <strong aria-live="polite">
          {played ? 50 : 49} / 100 {ui("steps")}
        </strong>
        <progress value={played ? 50 : 49} max={100} />
      </div>
      {!played && (
        <button
          type="button"
          className={s.primary}
          data-future-step=""
          onClick={() => {
            set(true);
            void audio.current?.play().catch(() => {});
          }}
        >
          <Footprints size={18} /> +1 {ui("step")}
        </button>
      )}
      <audio
        className={s.player}
        hidden={!played}
        controls
        ref={audio}
        src={sample.audio}
        preload="metadata"
        aria-label={ui("· Fictional sample")}
      />
      {played && (
        <blockquote>“{sample.words.map((w) => w.text).join(" ")}”</blockquote>
      )}
    </div>
  );
}

export default function FutureSelf(props: Props) {
  const { language } = useLanguage();
  return <Letter {...props} key={language} />;
}

function Letter({ walk, goal, back, covered }: Props) {
  const { language, copy: ui } = useLanguage();
  const t = labels(language);
  const { note, failed } = useNote();
  const [preview, example] = useState(false);
  const [dateMode, choose] = useState("tomorrow");
  const [custom, change] = useState("");
  const [draft, edit] = useState(String(goal));
  const [consent, allow] = useState(false);
  const [clip, saveClip] = useState<Blob>();
  useEffect(() => {
    if (!clip) edit(String(goal));
  }, [goal, clip]);
  const [mic, listen] = useState<MicStatus>();
  const [waiting, busy] = useState(false);
  const [pending, saving] = useState(false);
  const [confirm, verify] = useState("");
  const [error, warn] = useState("");
  const controller = useRef<AbortController | null>(null);
  const check = useRef<HTMLDivElement>(null);
  const today = walk.today;
  const next = today ? dateAt(today, 1) : "";
  const date =
    dateMode === "custom"
      ? custom
      : dateMode === "week"
        ? dateAt(today, 7)
        : next;
  const count = /^\d+$/.test(draft) ? Number(draft) : 0;
  const plan = futurePlan(today, date, count);
  const state = futureStatus(note, today, walk.days, walk.demo);
  const num = (n: number) => n.toLocaleString(language + "-IN");
  const storeError = ui("Couldn’t save. Check the date and browser storage.");
  const isDemo = preview || walk.demo;
  useEffect(() => {
    const cancel = () => {
      if (document.hidden) controller.current?.abort();
    };
    document.addEventListener("visibilitychange", cancel);
    return () => {
      controller.current?.abort();
      document.removeEventListener("visibilitychange", cancel);
    };
  }, []);
  useEffect(() => {
    if (covered || walk.active || walk.demo || note) {
      controller.current?.abort();
      allow(false);
      example(false);
      if (walk.demo || note) saveClip(undefined);
    }
  }, [covered, walk.active, walk.demo, note]);
  async function record() {
    if (
      walk.active ||
      controller.current ||
      covered ||
      walk.demo ||
      note ||
      document.hidden
    )
      return;
    const c = new AbortController();
    controller.current = c;
    warn("");
    busy(true);
    let ctx: AudioContext | undefined;
    try {
      document
        .querySelectorAll<HTMLMediaElement>("main audio,main video")
        .forEach((el) => el.pause());
      ctx = new AudioContext();
      void ctx.resume().catch(() => {});
      const raw = await captureQuestion(ctx, c.signal, listen);
      listen(undefined);
      const audio = await wave(raw);
      if (!c.signal.aborted) saveClip(audio);
    } catch (e) {
      if (!c.signal.aborted)
        warn(
          e instanceof QuietMic
            ? ui("Try again with a few clear words.")
            : t.noMic,
        );
    } finally {
      c.abort();
      controller.current = null;
      listen(undefined);
      busy(false);
      if (ctx) void ctx.close().catch(() => {});
    }
  }
  async function commit() {
    if (pending || walk.demo || covered || walk.active) return;
    warn("");
    if (note && confirm !== note.id) return;
    if (!note && (!plan || !clip || dayKey() !== today))
      return warn(storeError);
    saving(true);
    try {
      if (note) {
        await eraseNote(note);
        verify("");
      } else if (plan && clip) {
        await putNote({ ...plan, id: crypto.randomUUID(), audio: clip });
        saveClip(undefined);
        allow(false);
      }
      check.current?.scrollIntoView({ block: "start" });
    } catch {
      warn(storeError);
    } finally {
      saving(false);
    }
  }
  return (
    <section lang={language} className={s.sheet} data-future-self="">
      <div className={s.title} ref={check}>
        <button
          type="button"
          onClick={back}
          aria-label={ui("Back")}
          className={s.muted}
        >
          <ArrowLeft size={20} />
        </button>
        <h1>{t.title}</h1>
      </div>
      <div className={s.paper}>
        <div className={s.postmark} aria-hidden="true">
          {state?.earned ? <MailOpen /> : <Mail />}
        </div>
        <p>
          {isDemo
            ? t.intro
            : state?.earned
              ? t.ready
              : note
                ? t.sealed
                : t.intro}
        </p>
        <div className={s.waves} aria-hidden="true">
          {Array.from({ length: 37 }, (_, i) => (
            <i
              key={i}
              style={{
                height: Math.round(
                  5 + Math.abs(Math.sin(i * 1.65) * Math.sin(i * 0.3)) * 25,
                ),
              }}
            />
          ))}
        </div>
      </div>
      <div className={s.body}>
        {isDemo ? (
          <>
            {!covered && <Example />}
            <button
              type="button"
              className={s.muted}
              onClick={() => (walk.demo ? walk.toggleDemo() : example(false))}
            >
              {ui(walk.demo ? "Exit demo" : "End preview")}
            </button>
          </>
        ) : note && state ? (
          <>
            <div className={s.stamp} data-future-date={note.date}>
              <strong>{calendar(language, note.date)}</strong>
              <span>
                {state.earned ? <Check size={16} /> : <LockKeyhole size={16} />}{" "}
                {num(state.half)} / {num(note.goal)} {ui("steps")}
              </span>
            </div>
            {state.earned ? (
              <div data-future-unlocked="">
                <Player audio={note.audio} covered={covered} />
              </div>
            ) : (
              <div data-future-locked="" className={s.stack}>
                {state.ready && (
                  <div className={s.progress}>
                    <strong>
                      {num(state.steps)} / {num(state.half)} {ui("steps")}
                    </strong>
                    <progress value={state.steps} max={state.half} />
                  </div>
                )}
                <p>{t.count}</p>
                {state.ready && (
                  <>
                    <button
                      type="button"
                      className={s.primary}
                      disabled={walk.loading || covered}
                      onClick={walk.active ? walk.pause : walk.start}
                    >
                      <Footprints size={19} />
                      {ui(walk.active ? "Pause walk" : "Start walking")}
                    </button>
                    <small>
                      {ui(
                        walk.notice || "Keep this screen visible as you walk",
                      )}
                    </small>
                  </>
                )}
              </div>
            )}
            <small>{t.privacy}</small>
            {confirm === note.id ? (
              <div className={s.stack} role="group">
                <strong>{ui("Delete this memory?")}</strong>
                <button
                  type="button"
                  className={s.danger}
                  disabled={pending}
                  data-future-confirm=""
                  onClick={commit}
                >
                  {ui("Delete permanently")}
                </button>
                <button
                  type="button"
                  className={s.muted}
                  onClick={() => verify("")}
                >
                  {ui("Cancel")}
                </button>
              </div>
            ) : (
              <button
                type="button"
                data-future-delete=""
                className={s.muted}
                onClick={() => verify(note.id)}
              >
                <Trash2 size={16} />
                {ui("Delete memory")}
              </button>
            )}
          </>
        ) : walk.active ? (
          <button type="button" className={s.primary} onClick={walk.pause}>
            {ui("Pause walk")}
          </button>
        ) : clip ? (
          <div className={s.stack} data-future-review="">
            <Player audio={clip} covered={covered} />
            <button
              type="button"
              className={s.muted}
              disabled={pending}
              onClick={() => {
                saveClip(undefined);
                allow(false);
                warn("");
              }}
            >
              {ui("Discard and start over")}
            </button>
            <div className={s.dates}>
              {(["tomorrow", "week", "custom"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  className={s.muted}
                  aria-pressed={mode === dateMode}
                  data-future-when={mode}
                  onClick={() => choose(mode)}
                >
                  {t[mode]}
                </button>
              ))}
            </div>
            {dateMode === "custom" && (
              <input
                type="date"
                className={s.field}
                aria-label={t.custom}
                min={next}
                max={dateAt(today, 366)}
                value={custom}
                onChange={(e) => change(e.target.value)}
              />
            )}
            <label className={s.goal}>
              {t.goal}
              <input
                data-future-goal=""
                className={s.field}
                inputMode="numeric"
                value={draft}
                onChange={(e) =>
                  edit(
                    canonicalCommand(e.currentTarget.value).replaceAll(",", ""),
                  )
                }
                aria-invalid={count < 50 || count > 50000}
                maxLength={7}
              />
            </label>
            <small>
              {num(50)} – {num(50000)} {ui("steps")}
            </small>
            <label className={s.check}>
              <input
                type="checkbox"
                disabled={pending}
                checked={consent}
                onChange={(e) => allow(e.target.checked)}
              />
              {t.consent}
            </label>
            {consent && !covered && !pending && (
              <VoiceGoal draft={draft} onDraft={edit} />
            )}
            <div className={s.review} aria-live="polite">
              {plan ? (
                <>
                  <strong>{calendar(language, date)}</strong>
                  <p>{goalSpeech(language, count)}</p>
                </>
              ) : dateMode === "custom" && !futurePlan(today, date, 500) ? (
                t.custom
              ) : (
                t.goal
              )}
            </div>
            <small>{t.count}</small>
            <button
              type="button"
              className={s.primary}
              data-future-save=""
              onClick={commit}
              disabled={!plan || pending || covered}
            >
              <Check size={18} />
              {ui("Save on this device")}
            </button>
          </div>
        ) : (
          <>
            <h2>{t.prompt}</h2>
            {waiting ? (
              <div className={s.stack}>
                <progress
                  value={mic?.level || 0}
                  max={1}
                  aria-label={ui("Listening…")}
                />
                <button
                  type="button"
                  disabled={!mic || mic.elapsed < 1}
                  className={s.danger}
                  data-future-stop=""
                  onClick={() => mic?.finish()}
                >
                  <Square size={16} />
                  {ui("Stop recording")} · {mic?.elapsed || 0} / 20
                </button>
                <button
                  type="button"
                  className={s.muted}
                  onClick={() => controller.current?.abort()}
                >
                  {ui("Cancel")}
                </button>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  className={s.primary}
                  disabled={
                    !today || note === undefined || failed || covered || pending
                  }
                  data-future-record=""
                  onClick={record}
                >
                  <Mic size={20} />
                  {ui("Start recording")} · 20s
                </button>
                <small>{t.privacy}</small>
                <button
                  type="button"
                  className={s.muted}
                  data-future-demo=""
                  onClick={() => {
                    warn("");
                    example(true);
                  }}
                >
                  <CirclePlay size={18} />
                  {ui("Try demo")} {ui("· Fictional sample")}
                </button>
              </>
            )}
          </>
        )}
        {(failed || error) && <p role="alert">{failed ? storeError : error}</p>}
      </div>
    </section>
  );
}
