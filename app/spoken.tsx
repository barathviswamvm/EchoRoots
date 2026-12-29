"use client";
import { useCopy } from "./ui";

import Proof, { operations, type ProofItem } from "./proof";
import { useCallback, useEffect, useRef, useState } from "react";
import { Volume2, VolumeX, LoaderCircle, ListMusic } from "lucide-react";
import { playReply } from "../lib/conversation";
import { guides } from "../lib/guides";

export function useSpoken(language: string, covered: boolean) {
  const ui = useCopy();

  const [enabled, setEnabled] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(false);
  const [proof, mark] = useState<ProofItem[]>([]);
  const context = useRef<AudioContext | null>(null);
  const pending = useRef<AbortController | null>(null);
  const stop = useCallback(() => {
    pending.current?.abort();
    pending.current = null;
    setBusy(false);
  }, []);
  useEffect(() => {
    const hide = () => {
      if (document.hidden) stop();
    };
    const interrupt = (e: Event) => {
      if (e.target instanceof HTMLMediaElement) stop();
    };
    document.addEventListener("visibilitychange", hide);
    document.addEventListener("play", interrupt, true);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      document.removeEventListener("play", interrupt, true);
      pending.current?.abort();
      void context.current?.close();
      context.current = null;
    };
  }, [stop]);
  useEffect(() => {
    stop();
    setError(false);
  }, [language, covered, stop]);
  const speak = useCallback(
    async (cue: string) => {
      stop();
      if (document.hidden || document.querySelector("dialog[open]"))
        return false;
      const controller = new AbortController();
      pending.current = controller;
      const { signal } = controller;
      setBusy(true);
      setError(false);
      try {
        const ctx = (context.current ??= new AudioContext());
        void ctx.resume().catch(() => {});
        document
          .querySelectorAll("main audio")
          .forEach((el) => (el as HTMLAudioElement).pause());
        const res = await fetch("/api/guide", {
          method: "POST",
          signal,
          body: JSON.stringify({ language, cue }),
          headers: {
            "Content-Type": "application/json",
            "x-echo-request": "story",
          },
        });
        if (!res.ok) throw Error();
        mark(operations(res));
        await playReply(ctx, await res.blob(), signal);
      } catch {
        if (!signal.aborted) setError(true);
      } finally {
        if (!signal.aborted) {
          setBusy(false);
          pending.current = null;
        }
      }
      return !signal.aborted;
    },
    [stop, language],
  );
  const controls = (day: number) => (
    <div className="spoken">
      <button
        aria-pressed={enabled}
        onClick={() => {
          if (enabled) stop();
          else void speak("start");
          setEnabled(!enabled);
        }}
      >
        {busy ? (
          <LoaderCircle className="turning" />
        ) : enabled ? (
          <Volume2 />
        ) : (
          <VolumeX />
        )}
        {ui("Voice cues")}
        {enabled ? ui(" on") : ""} · {guides[language].native}
      </button>
      <button onClick={() => (busy ? stop() : void speak("day" + day))}>
        <ListMusic />
        {busy ? ui("Stop audio") : ui("Hear today’s question")}
      </button>
      <small role="status">
        {error
          ? ui("Audio unavailable. Try again or follow the text.")
          : enabled
            ? ui("Bulbul · Spoken milestones every 500 steps")
            : ui("Bulbul · AI walking guide")}
      </small>
      <Proof items={proof} />
    </div>
  );
  return { controls, enabled, stop, speak, busy, error };
}
