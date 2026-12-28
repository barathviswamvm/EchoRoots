"use client";

import { useEffect, useRef } from "react";
import {
  AudioLines,
  CirclePlay,
  Clock3,
  Mic,
  RotateCcw,
  Smartphone,
  X,
  ArrowRight,
  Headphones,
} from "lucide-react";
import { useCopy } from "./ui";
import type useWalk from "./use-walk";
import words from "../lib/walk-focus-copy.json";
import styles from "./walk-focus.module.css";

type Walk = ReturnType<typeof useWalk>;
const copy = (language: string) =>
  words[language as keyof typeof words] || words.en;

export function MotionRecovery({ w, language }: { w: Walk; language: string }) {
  const ui = useCopy();
  const text = copy(language);
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = panel.current;
    if (!el || document.querySelector("dialog[open]")) return;
    // A missing sensor may be detected six seconds after the first tap.
    // Keep the whole decision visible, including on shorter screens.
    el.focus({ preventScroll: true });
    el.scrollIntoView({ block: "nearest", behavior: "instant" });
  }, []);
  return (
    <section
      ref={panel}
      className={styles.recovery}
      tabIndex={-1}
      lang={language}
      data-motion-recovery={w.motionIssue}
      aria-labelledby="motion-title"
      aria-describedby="motion-reason"
    >
      <div className={styles.heading}>
        <span>
          <Smartphone size={21} />
        </span>
        <h1 id="motion-title">{text.title}</h1>
        <button
          type="button"
          onClick={w.dismissNotice}
          data-recover="close"
          aria-label={ui("Close")}
        >
          <X size={19} />
        </button>
      </div>
      <p role="alert" id="motion-reason">
        {w.motionIssue === "denied"
          ? ui(
              "Motion access is off. Allow it in your browser settings, then try again.",
            )
          : ui("No motion readings. Check motion access or try another phone.")}
      </p>
      <div className={styles.actions}>
        <button type="button" data-recover="retry" onClick={w.start}>
          <RotateCcw size={17} /> {ui("Try again")}
        </button>
        <button
          type="button"
          data-recover="timer"
          onClick={() => {
            w.dismissNotice();
            window.dispatchEvent(new Event("amma:solo-timer"));
          }}
        >
          <Clock3 size={18} /> {text.timer}
        </button>
        <button
          type="button"
          data-recover="practice"
          onClick={() => {
            w.dismissNotice();
            location.hash = "twenty";
          }}
        >
          <CirclePlay size={19} /> {text.practice}
        </button>
      </div>
    </section>
  );
}

export function NextStory({
  language,
  gap,
  hear,
  voice,
}: {
  language: string;
  gap: number;
  hear?: () => void;
  voice: () => void;
}) {
  const text = copy(language);
  return (
    <div className={styles.next} lang={language}>
      {hear && (
        <button type="button" onClick={hear} data-walk-action="hear">
          <Headphones size={18} />
          {text.listen}
          <ArrowRight size={15} />
        </button>
      )}
      <div data-next-story={gap}>
        <AudioLines size={20} />
        <span>
          {gap === 1 ? text.one : text.next.replace("{n}", String(gap))}
        </span>
      </div>
      <button type="button" onClick={voice} data-walk-action="voice">
        <Mic size={17} />
        {text.voice}
      </button>
    </div>
  );
}
