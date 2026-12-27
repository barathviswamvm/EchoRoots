"use client";
import { useEffect, useState } from "react";
import { Footprints, HeartPulse, Volume2, Moon } from "lucide-react";
import copy from "../lib/impact-copy.json";
import { walkImpact, impactExample } from "../lib/walking-impact.mjs";
import type { Days } from "./use-walk";

import s from "./walking-impact.module.css";

export function impactWords(language: string) {
  return copy[language as keyof typeof copy] || copy.en;
}

export default function WalkingImpact({
  days,
  today,
  language,
}: {
  days: Days;
  today: string;
  language: string;
}) {
  const [example, show] = useState(false);
  const t = impactWords(language);
  const result = example ? impactExample(today) : walkImpact(days, today);
  const { heard, quiet, enough } = result;
  useEffect(() => {
    const open = () => {
      if (location.hash === "#impact")
        document
          .getElementById("impact")
          ?.scrollIntoView({ block: "start", behavior: "instant" });
    };
    const id = requestAnimationFrame(open);
    window.addEventListener("hashchange", open);
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener("hashchange", open);
    };
  }, []);
  return (
    <section
      id="impact"
      data-impact={example ? "example" : "local"}
      className={s.panel}
      lang={language}
    >
      <div className={s.title}>
        <HeartPulse size={27} />
        <h2>{t.title}</h2>
      </div>
      <div className={s.options}>
        {[t.mine, t.sample].map((label, i) => (
          <button
            type="button"
            key={i}
            aria-pressed={example === (i === 1)}
            onClick={() => show(i === 1)}
          >
            {label}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        <p className={s.window}>
          {example && <strong>{t.sample} · </strong>}
          {t.window}
        </p>
        {!enough && (
          <div className={s.collect}>
            <Footprints size={18} />
            {t.waiting}
          </div>
        )}
        {[heard, quiet].map((row, i) => {
          const Icon = i ? Moon : Volume2;
          return (
            <div key={i} className={s.row}>
              <div className={s.read}>
                <span>
                  <Icon size={17} />
                  {i ? t.quiet : t.heard}
                </span>
                <b>
                  {enough
                    ? row.rate + "%"
                    : row.count >= 3
                      ? "✓ " + row.count
                      : row.count + " / 3"}
                </b>
              </div>
              <div className={s.track}>
                <div
                  style={{
                    width:
                      (enough
                        ? row.rate
                        : Math.min(100, (row.count * 100) / 3)) + "%",
                  }}
                />
              </div>
              {enough && (
                <div className={s.stats}>
                  <span>
                    {t.goals} · {row.finished} / {row.count}
                  </span>
                  <span>
                    {t.back} ·{" "}
                    {row.eligible ? row.back + " / " + row.eligible : "—"}
                  </span>
                </div>
              )}
            </div>
          );
        })}
        {enough && (
          <div className={s.after}>
            <Footprints size={21} />
            <span>{t.after}</span>
            <b>{result.after}</b>
          </div>
        )}
      </div>
      <details>
        <summary>{t.how}</summary>
        <p>{t.detail}</p>
      </details>
      <p className={s.caution}>{t.caution}</p>
    </section>
  );
}
