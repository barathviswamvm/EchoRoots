"use client";
import { useState, useEffect } from "react";
import { Sunrise, X, Footprints, AudioLines } from "lucide-react";
import { walkWords } from "../lib/return-copy";
import { returnTarget } from "../lib/comeback.mjs";
import { storyFor } from "../lib/family-stories";
import type { Memory } from "../lib/archive";
import type useWalk from "./use-walk";
import { useLanguage } from "./ui";
import "./return.css";

export default function Comeback({
  w,
  goal,
  library,
}: {
  w: ReturnType<typeof useWalk>;
  goal: number;
  library: Memory[];
}) {
  const { language, copy } = useLanguage(),
    t = walkWords(language);
  const n = returnTarget(w.days, w.today, goal);
  const [hidden, hide] = useState(false);
  const earned = Object.values(w.days).flatMap((d) => d.unlocked);
  const own = library.find(
    (m) => m.created > 0 && m.clip && earned.includes(m.id),
  );
  const [url, setUrl] = useState("");
  const sample = storyFor(language);
  useEffect(() => {
    if (!own?.clip || !n || hidden) {
      setUrl("");
      return;
    }
    const href = URL.createObjectURL(own.clip);
    setUrl(href);
    return () => URL.revokeObjectURL(href);
  }, [own?.clip, n, hidden]);
  if (!n || hidden) return null;
  const done = w.day.steps >= n;
  return (
    <section className="returnWalk" data-return={n}>
      <div>
        <Sunrise size={21} />
        <strong>{t.welcome}</strong>
        <button onClick={() => hide(true)} aria-label={copy("Close")}>
          <X size={18} />
        </button>
      </div>
      <p>{done ? t.done : t.trySteps.replace("{n}", String(n))}</p>
      <div>
        <progress
          value={Math.min(n, w.day.steps)}
          max={n}
          aria-label={t.welcome}
        />
        <b>
          {Math.min(n, w.day.steps)} / {n}
        </b>
      </div>
      {!done && !w.active && (
        <button
          className="returnStart"
          disabled={w.loading}
          onClick={() => void w.start()}
        >
          <Footprints size={17} />
          {copy("Start walking")}
        </button>
      )}
      <details>
        <summary>
          <AudioLines size={17} /> {t.company}
        </summary>
        <small>{own && url ? own.speaker : t.sample}</small>
        <audio
          src={url || sample?.audio}
          controls
          preload="none"
          aria-label={t.company}
        />
        {(!url || !own) && (
          <p lang={language}>{sample?.words.map((w) => w.text).join(" ")}</p>
        )}
      </details>
    </section>
  );
}
