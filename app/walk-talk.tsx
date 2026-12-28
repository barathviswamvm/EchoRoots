"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Mic, MicOff, X, AudioLines, Activity } from "lucide-react";
import { useCopy, useLanguage } from "./ui";
import type { Memory } from "../lib/archive";
import { storyById } from "../lib/family-stories";
import { isDemoStory } from "../lib/journey.mjs";
import { playReply, type Reference } from "../lib/conversation";
import {
  openMic,
  captureQuestion,
  QuietMic,
  transcribeQuestion,
} from "../lib/question";
import { requestAnswer } from "../lib/answer-request.mjs";
import { excerpt } from "../lib/evidence.mjs";
import { listeningHint } from "../lib/listening.mjs";
import { intent, remainingId, replyText, walkCopy } from "../lib/walk-talk.mjs";
import Proof, { operations, type ProofItem } from "./proof";
import "./walk-talk.css";
import { outdoorCopy } from "../lib/outdoor-copy.mjs";
import { restWords } from "../lib/encourage-copy.mjs";

type Props = {
  lang: string;
  remaining: number;
  live: boolean;
  voice: boolean;
  stories: Memory[];
  preview: boolean;
  close: () => void;
  onPause: (command?: string) => void;
  onSlow: () => void;
};
type Caption = { source: string; text: string; lang?: string };

const post = (url: string, payload: unknown, signal: AbortSignal) =>
  fetch(url, {
    method: "POST",
    signal,
    headers: { "Content-Type": "application/json", "x-echo-request": "story" },
    body: JSON.stringify(payload),
  });

export default function WalkTalk({
  lang,
  remaining,
  live,
  voice,
  stories,
  preview,
  close,
  onPause,
  onSlow,
}: Props) {
  const ui = useCopy();
  const { language } = useLanguage();
  const words = walkCopy(lang);
  const panel = useRef<HTMLDivElement>(null);
  const left = useRef(remaining);
  const audioOn = useRef(voice);
  const pending = useRef<AbortController | null>(null);
  const [active, setActive] = useState(false);
  const [recording, setRecording] = useState(false);
  const [micBlocked, blocked] = useState(false);
  const [status, setStatus] = useState("");
  const [query, setQuery] = useState("");
  const [caption, setCaption] = useState<Caption | null>(null);
  const [proof, setProof] = useState<ProofItem[]>([]);
  const [chosen, choose] = useState(preview ? "home-" + language : "");
  // Preview uses only regional fictional stories. A real walk starts in coach
  // mode, with only eligible, unlocked recordings offered for opt-in search.
  const choices = stories.filter((s) =>
    preview ? !!storyById(s.id) : !isDemoStory(s),
  );
  const picked = choices.find((s) => s.id === chosen);
  const script = picked && storyById(picked.id);
  const locale = lang + "-IN";
  const stop = useCallback((message = "") => {
    pending.current?.abort();
    pending.current = null;
    setRecording(false);
    setActive(false);
    setStatus(message);
  }, []);
  useEffect(() => {
    left.current = remaining;
  }, [remaining]);
  useEffect(() => {
    audioOn.current = voice;
    if (!voice) stop();
  }, [voice, stop]);
  useEffect(() => {
    const hide = () => {
      if (document.hidden) stop();
    };
    const exit = () => stop();
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("pagehide", exit);
    window.addEventListener("workout:yield-audio", exit);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("pagehide", exit);
      window.removeEventListener("workout:yield-audio", exit);
      pending.current?.abort();
    };
  }, [stop]);
  useEffect(() => {
    panel.current?.scrollIntoView({ block: "nearest" });
  }, [recording, caption, status]);
  const reset = () => {
    stop();
    setCaption(null);
    setProof([]);
    setQuery("");
  };
  async function run(command?: string) {
    if (document.hidden || pending.current) return;
    const control = new AbortController();
    pending.current = control;
    const { signal } = control;
    const handsFree = !command;
    blocked(false);
    setRecording(handsFree);
    setActive(true);
    setStatus(handsFree ? "Waiting for mic…" : "");
    setCaption(null);
    setQuery("");
    setProof([]);
    const deadline = setTimeout(
      () =>
        stop(
          "Three-minute session ended. Start a new conversation when you’re ready.",
        ),
      180000,
    );
    signal.addEventListener("abort", () => clearTimeout(deadline), {
      once: true,
    });
    let audio: AudioContext;
    try {
      audio = new AudioContext();
    } catch {
      stop("Audio unavailable. Try again or follow the text.");
      if (command && intent(command, lang) === "rest") onPause(command);
      if (command && intent(command, lang) === "slow") onSlow();
      return;
    }
    const context = audio;
    signal.addEventListener(
      "abort",
      () => void context.close().catch(() => {}),
      { once: true },
    );
    const history: Reference[] = [];
    async function answer(input: string, events: ProofItem[]) {
      signal.throwIfAborted();
      const action = intent(input, lang);
      setQuery(input);
      setCaption(null);
      setProof(events);
      if (action === "end") {
        stop("Conversation ended. The microphone is off.");
        return;
      }
      if (action === "rest") {
        stop();
        onPause(input);
        return;
      }
      if (action === "slow") onSlow();
      const narrate = async (id: string) => {
        const text = replyText(lang, id);
        if (!text) return;
        setCaption({ source: ui("Voice coaching"), text, lang });
        if (!audioOn.current || !live) return;
        const res = await post(
          "/api/workout",
          { language: lang, cue: id },
          signal,
        );
        signal.throwIfAborted();
        if (!res.ok) throw Error();
        setCaption({ source: "Bulbul · " + ui("Voice coaching"), text, lang });
        setProof([...events, ...operations(res)]);
        await playReply(context, await res.blob(), signal);
      };
      setStatus("Playing answer · Mic muted");
      if (action === "slow") return narrate("reduced");
      if (action === "progress") return narrate(remainingId(left.current));
      if (!picked?.clip || !chosen) return narrate("miss");
      const name =
        (isDemoStory(picked) ? ui("AI sample") : ui("Original voice note")) +
        " · " +
        picked.speaker;
      if (action === "story") {
        setCaption({
          source: name,
          text: picked.transcript,
          lang: picked.locale,
        });
        if (audioOn.current) await playReply(context, picked.clip, signal);
        return;
      }
      setStatus("Searching · Mic muted");
      const { response: result, data } = await requestAnswer(
        {
          question: input,
          uiLanguage: language,
          history,
          sources: [
            {
              speaker: picked.speaker,
              locale: picked.locale,
              words: picked.words.map((w) => w.text),
            },
          ],
        },
        signal,
      );
      const { match, unverified } = data;
      signal.throwIfAborted();
      if (!result.ok) throw Error();
      events.push(...operations(result));
      setProof([...events]);
      setStatus("Playing answer · Mic muted");
      if (!match || unverified || match.source !== 0) return narrate("miss");
      const clip = await excerpt(
        picked.clip,
        picked.words,
        match.first,
        match.last,
      );
      signal.throwIfAborted();
      history.push({ source: 0, question: input, first: match.first });
      if (history.length > 4) history.shift();
      setCaption({
        source:
          name +
          " · " +
          clip.start.toFixed(2) +
          "–" +
          clip.end.toFixed(2) +
          "s",
        text: picked.words
          .slice(match.first, match.last + 1)
          .map((w) => w.text)
          .join(" "),
        lang: picked.locale,
      });
      if (audioOn.current) await playReply(context, clip.audio, signal);
    }
    try {
      void context.resume().catch(() => {});
      if (command) {
        await answer(command, []);
        if (!signal.aborted) stop();
        return;
      }
      const stream = await openMic(signal).catch((error) => {
        if (!signal.aborted) blocked(true);
        throw error;
      });
      while (!signal.aborted && !document.hidden) {
        const recording = await captureQuestion(
          context,
          signal,
          () => setStatus("Listening…"),
          stream,
        );
        signal.throwIfAborted();
        setStatus("Transcribing · Mic muted");
        let events: ProofItem[] = [];
        const input = await transcribeQuestion(
          recording,
          signal,
          locale,
          (r) => (events = operations(r)),
        );
        await answer(input, events);
      }
    } catch (error) {
      if (!signal.aborted)
        stop(
          error instanceof QuietMic
            ? "Conversation ended after seven quiet seconds. The microphone is off."
            : "Conversation interrupted. Please try again.",
        );
    } finally {
      if (!signal.aborted) stop();
    }
  }
  return (
    <div ref={panel} className="wtPanel">
      <div className="wtHeading">
        <AudioLines size={18} />
        <b lang={lang}>{words.title}</b>
        <button
          aria-label={ui("Close")}
          onClick={() => {
            stop();
            close();
          }}
        >
          <X size={18} />
        </button>
      </div>
      {!recording && (
        <label>
          {ui("Search in")}
          <select
            disabled={active}
            value={picked?.id || ""}
            onChange={(e) => {
              reset();
              choose(e.currentTarget.value);
            }}
          >
            <option value="">{words.coach}</option>
            {choices.map((s) => (
              <option key={s.id} value={s.id}>
                {isDemoStory(s) ? ui("AI sample") : s.speaker} · {s.title}
              </option>
            ))}
          </select>
        </label>
      )}
      <div className="wtPrompts" lang={lang}>
        {[
          words.progress,
          words.slow,
          restWords(lang).tired,
          words.rest,
          ...(picked ? [words.story] : []),
        ].map((s) => {
          const label = s.split("|")[0];
          return (
            <button
              key={label}
              disabled={active}
              onClick={() => void run(label)}
            >
              {label}
            </button>
          );
        })}
      </div>
      {preview && !active && (
        <button
          className="woMixedTry"
          lang={lang}
          data-mixed-try=""
          onClick={() => void run(outdoorCopy(lang).example)}
        >
          <AudioLines size={18} />
          <span>
            {ui("Try demo")} · “{outdoorCopy(lang).example}”
          </span>
        </button>
      )}
      {script && (
        <small>
          {script.q1} · {script.q2}
        </small>
      )}
      {live && !recording && !active && (
        <details className="wtPermission">
          <summary>
            <Mic size={16} />
            {ui("Ask by voice")}
          </summary>
          <p>
            {ui(
              "Sarvam receives your question, including mic audio if you speak, plus selected transcripts and speaker labels. Conversations use your last four answered questions for context. Saved recordings stay on this device during search.",
            )}
          </p>
          <p>{listeningHint(language, locale)}</p>
          <button className="wtStart" onClick={() => void run()}>
            <Mic size={16} />
            {ui("Start conversation")}
          </button>
        </details>
      )}
      {active && (
        <button
          className="wtEnd"
          onClick={() => stop("Conversation ended. The microphone is off.")}
        >
          {recording ? <MicOff size={16} /> : <Activity size={16} />}
          {recording ? ui("End conversation") : ui("Stop")}
        </button>
      )}
      <div role="status">
        {micBlocked ? (
          <small className="wtStatus" data-mic-help="">
            {outdoorCopy(language).mic}
          </small>
        ) : (
          status && <small className="wtStatus">{ui(status)}</small>
        )}
        {query && <small lang={lang}>“{query}”</small>}
        {caption && (
          <div className="wtCaption">
            <b>{caption.source}</b>
            <p lang={caption.lang}>{caption.text}</p>
          </div>
        )}
      </div>
      <Proof items={proof} />
    </div>
  );
}
