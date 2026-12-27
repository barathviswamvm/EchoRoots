"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CircleCheck, Leaf, Play, Square, HeartHandshake } from "lucide-react";
import type { Memory } from "../lib/archive";
import { restWords } from "../lib/encourage-copy.mjs";
import { earnedCheer } from "../lib/encourage-walk.mjs";
import { playReply } from "../lib/conversation";
import { useCopy } from "./ui";

type Props = {
  lang: string;
  preview: boolean;
  voice: boolean;
  available: boolean;
  stories: Memory[];
  canEase: boolean;
  easy: boolean;
  selectEasy: () => void;
};

export default function EncourageRest({
  lang,
  preview,
  voice,
  available,
  stories,
  canEase,
  easy,
  selectEasy,
}: Props) {
  const ui = useCopy();
  const copy = restWords(lang);
  const note: Memory | null = earnedCheer(stories, lang, preview);
  const player = useRef<AbortController | null>(null);
  const panel = useRef<HTMLElement>(null);
  const [playing, play] = useState(false);
  const [error, fail] = useState(false);
  const stop = useCallback(() => {
    player.current?.abort();
    player.current = null;
    play(false);
  }, []);
  useEffect(() => {
    panel.current?.focus({ preventScroll: true });
    panel.current?.scrollIntoView({ block: "center" });
  }, []);
  useEffect(() => {
    const hide = () => {
      if (document.hidden) stop();
    };
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("pagehide", stop);
    window.addEventListener("workout:yield-audio", stop);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("pagehide", stop);
      window.removeEventListener("workout:yield-audio", stop);
      stop();
    };
  }, [stop, lang, voice, available, note?.id]);
  async function listen() {
    if (player.current) return stop();
    if (!voice || !available || document.hidden) return;
    const controller = new AbortController();
    const { signal } = controller;
    player.current = controller;
    play(true);
    fail(false);
    const timer = setTimeout(() => controller.abort(), 20000);
    try {
      const context = new AudioContext();
      signal.addEventListener(
        "abort",
        () => {
          void context.close().catch(() => {});
        },
        { once: true },
      );
      await context.resume();
      signal.throwIfAborted();
      let clip = note?.clip;
      if (!clip) {
        const response = await fetch("/api/workout", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-echo-request": "story",
          },
          body: JSON.stringify({ language: lang, cue: "encourage" }),
          signal,
        });
        if (!response.ok) throw Error();
        clip = await response.blob();
      }
      signal.throwIfAborted();
      await playReply(context, clip, signal);
    } catch {
      if (player.current === controller) fail(true);
    } finally {
      clearTimeout(timer);
      if (player.current === controller) stop();
    }
  }
  return (
    <section
      lang={lang}
      tabIndex={-1}
      ref={panel}
      className="woRest"
      aria-labelledby="wo-rest-title"
    >
      <h3 id="wo-rest-title">
        <Leaf size={18} />
        {copy.title}
      </h3>
      <p>{copy.line}</p>
      {note && <p dir="auto">“{note.transcript}”</p>}
      <div className="woRestChoices">
        {canEase && (
          <button
            className="woRestEasy"
            aria-pressed={easy}
            disabled={easy}
            onClick={selectEasy}
          >
            {easy ? <CircleCheck size={17} /> : <HeartHandshake size={17} />}
            {easy ? copy.changed : copy.easy}
          </button>
        )}
        {voice && (
          <button className="woRestPlay" disabled={!available} onClick={listen}>
            {playing ? <Square size={15} /> : <Play size={15} />}
            {playing
              ? ui("Stop")
              : note
                ? ui("Original voice note") + " · " + note.speaker
                : copy.source + " · Bulbul"}
          </button>
        )}
      </div>
      {error && (
        <small role="status">
          {ui("Audio unavailable. Try again or follow the text.")}
        </small>
      )}
    </section>
  );
}
