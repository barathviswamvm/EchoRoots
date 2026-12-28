"use client";
import { useEffect, useState } from "react";
import {
  ChevronRight,
  Clock3,
  Moon,
  Sunrise,
  Sunset,
  Sun,
  ShieldCheck,
} from "lucide-react";
import { useCopy } from "./ui";
import { paceNames } from "../lib/coach.mjs";
import {
  routineKey,
  emptyRoutine,
  readRoutine,
  saveRoutine,
  routineStats,
  exampleRoutine,
} from "../lib/routine.mjs";
import localized from "../lib/routine-copy.json";
import exampleLabel from "../lib/voice-goal-copy.json";
import SummaryVoice from "./summary-voice";
import s from "./routine.module.css";

export function routineCopy(language: string) {
  return localized[language as keyof typeof localized] || localized.en;
}

type Result = ReturnType<typeof routineStats>;
function phrases(stats: Result, language: string) {
  const t = routineCopy(language);
  const num = (v: number) => v.toLocaleString(language + "-IN");
  return [
    stats.period === null
      ? ""
      : t.habit
          .replace("{part}", t.parts[stats.period])
          .replace("{n}", num(stats.high))
          .replace("{total}", num(stats.count)),
    stats.last
      ? t.last
          .replace("{steps}", num(stats.last.steps))
          .replace("{goal}", num(stats.last.goal))
      : "",
    stats.target ? t.next.replace("{goal}", num(stats.target)) : "",
  ];
}

export function Routine({
  language,
  days,
  today,
  plan,
  apply,
}: {
  language: keyof typeof localized;
  days: Record<string, { steps: number }>;
  today: string;
  plan: { goal: number; rest: string };
  apply: (value: number) => void;
}) {
  const ui = useCopy();
  const [memory, set] = useState<ReturnType<typeof readRoutine>>(null);
  const [error, warn] = useState(false);
  const [example, show] = useState(false);
  useEffect(() => {
    const refresh = () => {
      try {
        const raw = localStorage.getItem(routineKey);
        const current = readRoutine(raw, today);
        if (current && raw !== JSON.stringify(current))
          localStorage.setItem(routineKey, JSON.stringify(current));
        set(current);
        warn(false);
      } catch {
        warn(true);
      }
    };
    refresh();
    window.addEventListener("storage", refresh);
    window.addEventListener(routineKey, refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener(routineKey, refresh);
    };
  }, [today]);
  const t = localized[language];
  const stats = example
    ? exampleRoutine(today)
    : routineStats(memory, days, today, plan);
  const [habit, previous, next] = phrases(stats, language);
  const Icon =
    stats.period === null ? Clock3 : [Sunrise, Sun, Sunset, Moon][stats.period];
  return (
    <section data-routine="" className={s.routine} lang={language}>
      <h3>
        <Icon size={21} />
        {t.title}
      </h3>
      <p>{t.privacy}</p>
      {(memory || example) && (
        <div
          className={s.day}
          data-routine-mode={example ? "example" : "mine"}
          aria-live="polite"
        >
          {example && <strong>{ui("Simulated steps · Nothing saved")}</strong>}
          {habit && <b>{habit}</b>}
          {stats.last ? <span>{previous}</span> : <span>{t.waiting}</span>}
          {stats.last?.effort && (
            <span>
              {ui("Walking coach")} ·{" "}
              {ui(paceNames[stats.last.effort as keyof typeof paceNames])}
            </span>
          )}
          {next && <b>{next}</b>}
          {stats.last && (
            <SummaryVoice
              key={String(example) + language}
              language={language}
              steps={stats.last.steps}
              metres={0}
              narration={(code) =>
                phrases(stats, code).filter(Boolean).join(". ")
              }
            />
          )}
          {!example &&
            stats.target &&
            !days[today]?.steps &&
            plan.rest !== today &&
            stats.target !== plan.goal && (
              <button
                type="button"
                data-routine-apply=""
                className={s.save}
                onClick={() => apply(stats.target!)}
              >
                {ui("Set goal ·")}{" "}
                {stats.target.toLocaleString(language + "-IN")}{" "}
                <ChevronRight size={16} />
              </button>
            )}
        </div>
      )}
      <div className={s.choices}>
        <button
          data-routine-toggle=""
          type="button"
          onClick={() => {
            try {
              saveRoutine(memory ? null : emptyRoutine());
              show(false);
            } catch {
              warn(true);
            }
          }}
        >
          <ShieldCheck size={17} />
          {memory ? t.clear : t.enable}
        </button>
        <button
          type="button"
          data-routine-preview=""
          aria-pressed={example}
          onClick={() => show(!example)}
        >
          {example ? ui("Close") : exampleLabel[language].sample}
        </button>
      </div>
      {error && (
        <span role="alert">
          {ui("Preferences couldn’t be saved on this device.")}
        </span>
      )}
    </section>
  );
}
