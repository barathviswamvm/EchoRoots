"use client";
import { useEffect, useState, useRef } from "react";
import {
  AudioLines,
  Check,
  ChevronDown,
  Footprints,
  Leaf,
  Volume2,
} from "lucide-react";
import { Routine, routineCopy } from "./routine";
import { logRoutine } from "../lib/routine.mjs";
import { pacePlan } from "../lib/pace-guide.mjs";
import { paceNames } from "../lib/coach.mjs";
import { movement } from "../lib/fitness.mjs";
import { resolutionKey } from "../lib/resolution.mjs";
import { recapText } from "../lib/pace-recap.mjs";
import labels from "../lib/pace-copy.json";
import { useCopy } from "./ui";
import type { useTraining } from "./fitness";
import styles from "./pace-guide.module.css";

type Props = {
  days: Record<string, { steps: number }>;
  language?: string;
  today: string;
  partner?: { steps: number[] } | null;
  settings: ReturnType<typeof useTraining>;
};
type Edition = keyof typeof labels;
type Stats = {
  language: Edition;
  steps: number;
  metres: number;
  goal: number;
  together: boolean;
  next: number | null;
  after?: number | undefined;
};
type Effort = keyof typeof paceNames;
type Reason = "start" | "usual" | "resume" | "grow";

export function Recap({ stats }: { stats: Stats }) {
  const ui = useCopy();
  const words = labels[stats.language];
  const preview = recapText(stats);
  const [consent, setConsent] = useState(false);
  const [state, set] = useState<"ready" | "pending" | "failed" | "loaded">(
    "ready",
  );
  const player = useRef<HTMLAudioElement>(null);
  const file = useRef("");
  const task = useRef<AbortController | null>(null);
  function reset() {
    task.current?.abort();
    task.current = null;
    player.current?.pause();
    player.current?.removeAttribute("src");
    if (file.current) URL.revokeObjectURL(file.current);
    file.current = "";
  }
  useEffect(() => {
    const audio = player.current;
    const pause = () => audio?.pause();
    document.addEventListener("visibilitychange", pause);
    return () => {
      document.removeEventListener("visibilitychange", pause);
      // React may detach the audio ref before passive effect cleanup.
      pause();
      reset();
    };
  }, []);
  async function hear() {
    if (!consent || task.current || !preview || !player.current) return;
    set("pending");
    const job = new AbortController();
    task.current = job;
    try {
      const response = await fetch("/api/pace-guide", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-echo-request": "story",
        },
        body: JSON.stringify({ stats, consent: true }),
        signal: job.signal,
      });
      if (
        !response.ok ||
        !response.headers.get("Content-Type")?.startsWith("audio/wav")
      )
        throw Error();
      const wav = await response.blob();
      if (!player.current || job.signal.aborted) return;
      file.current = URL.createObjectURL(wav);
      const audio = player.current;
      audio.src = file.current;
      set("loaded");
      // On mobile Safari a second tap may be required. Native controls remain available.
      if (!document.hidden) await audio.play().catch(() => {});
    } catch {
      if (!job.signal.aborted) set("failed");
    } finally {
      if (task.current === job) task.current = null;
    }
  }
  if (!preview) return null;
  return (
    <div className={styles.recap} data-pace-recap="">
      <p>{preview}</p>
      <label>
        <input
          type="checkbox"
          checked={consent}
          onChange={(event) => {
            setConsent(event.target.checked);
            if (!event.target.checked) {
              reset();
              set("ready");
            }
          }}
        />
        <span>{words.consent}</span>
      </label>
      {state !== "loaded" && (
        <button
          type="button"
          data-pace-play=""
          disabled={!consent || state === "pending"}
          className={styles.action}
          onClick={hear}
        >
          <Volume2 size={17} />{" "}
          {state === "pending"
            ? ui("Loading voice…")
            : state === "failed"
              ? ui("Try again")
              : ui("Listen")}{" "}
          · Bulbul
        </button>
      )}
      {state === "failed" && (
        <span role="status">{ui("No response. Please retry.")}</span>
      )}
      <audio
        controls
        ref={player}
        hidden={state !== "loaded"}
        aria-label={words.title}
        onPlay={(event) =>
          document.querySelectorAll("audio").forEach((a) => {
            if (a !== event.currentTarget) a.pause();
          })
        }
        onError={() => {
          if (file.current) {
            reset();
            set("failed");
          }
        }}
      />
    </div>
  );
}

export default function PaceGuide({
  days,
  today,
  language = "en",
  partner,
  settings,
}: Props) {
  const ui = useCopy();
  const [effort, choose] = useState<Effort>("steady");
  const [open, show] = useState(false);
  const panel = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const visit = () => {
      if (
        !settings.plan ||
        !panel.current ||
        !["#routine", "#walk-recap"].includes(location.hash)
      )
        return;
      const target =
        location.hash === "#routine" ? "[data-routine]" : "[data-pace-recap]";
      history.replaceState(
        null,
        "",
        location.pathname + location.search + "#walk",
      );
      panel.current.open = true;
      show(true);
      requestAnimationFrame(() =>
        (panel.current?.querySelector(target) || panel.current)?.scrollIntoView(
          { block: "center", behavior: "instant" },
        ),
      );
    };
    visit();
    window.addEventListener("hashchange", visit);
    return () => window.removeEventListener("hashchange", visit);
  }, [today, settings.plan]);
  const [raw, store] = useState<string | null>(null);
  useEffect(() => {
    const refresh = () => {
      try {
        store(localStorage.getItem(resolutionKey));
      } catch {
        store(null);
      }
    };
    refresh();
    window.addEventListener("storage", refresh);
    window.addEventListener(resolutionKey, refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener(resolutionKey, refresh);
    };
  }, []);
  const [saved, affirm] = useState<{
    goal: number;
    previous: number;
    today: string;
  } | null>(null);
  const locale: Edition = Object.hasOwn(labels, language)
    ? (language as Edition)
    : "en";
  const words = labels[locale];
  const { plan, cm } = settings;
  if (!plan || !today) return null;
  const accepted = saved?.today === today && saved.goal === plan.goal;
  const walk = pacePlan(
    days,
    today,
    accepted ? { ...plan, goal: saved.previous } : plan,
    effort,
    raw,
  );
  if (!walk) return null;
  const { steps, metres } = movement(days[today], cm);
  const together =
    partner?.steps?.length === 7 &&
    Number.isSafeInteger(partner.steps[6]) &&
    partner.steps[6] > 0;
  const stats = {
    language: locale,
    goal: plan.goal,
    steps,
    metres,
    together,
    next: walk.resting ? null : walk.target,
  };
  const max = Math.max(1, ...walk.samples.map((d) => d.steps));
  const format = (n: number) => n.toLocaleString(locale + "-IN");
  const title =
    steps > 0
      ? words.title
      : walk.resting
        ? ui("Recovery day")
        : ui("Walking coach");
  return (
    <details
      ref={panel}
      data-pace-guide=""
      className={styles.guide}
      onToggle={(e) => show(e.currentTarget.open)}
      lang={locale}
    >
      <summary>
        <span className={styles.badge}>
          {steps > 0 ? (
            <AudioLines size={21} />
          ) : walk.resting ? (
            <Leaf size={21} />
          ) : (
            <Footprints size={21} />
          )}
        </span>
        <span>
          {title}
          <small>
            {walk.resting
              ? ui("Keep my rest day")
              : steps === 0 && !open
                ? routineCopy(locale).title
                : ui("Next walk") +
                  " · " +
                  format(walk.target) +
                  " " +
                  ui("steps")}
          </small>
        </span>
        <ChevronDown size={17} />
      </summary>
      {open && (
        <div className={styles.inside}>
          {!!steps && <Recap stats={stats} key={JSON.stringify(stats)} />}
          <Routine
            language={locale}
            days={days}
            today={today}
            plan={plan}
            apply={settings.saveGoal}
          />
          {walk.resting && !steps && (
            <p>{ui("Rest today. Your goal returns tomorrow.")}</p>
          )}
          {!walk.resting && (
            <>
              <div
                className={styles.effort}
                role="group"
                aria-label={ui("Today’s effort")}
              >
                {(Object.keys(paceNames) as Effort[]).map((k) => (
                  <button
                    key={k}
                    type="button"
                    aria-pressed={k === effort}
                    onClick={() => {
                      choose(k);
                      logRoutine({ effort: k }, today);
                    }}
                  >
                    {ui(paceNames[k])}
                  </button>
                ))}
              </div>
              <div className={styles.suggestion} aria-live="polite">
                <b>
                  {format(walk.target)} {ui("steps")}
                </b>
                <p>{words[walk.reason as Reason]}</p>
              </div>
              <div className={styles.trend}>
                <div className={styles.bars} aria-hidden="true">
                  {walk.samples.map((sample, i) => (
                    <span
                      key={i}
                      style={{
                        height: sample.rest
                          ? "auto"
                          : Math.max(0.085, sample.steps / max) * 100 + "%",
                        background: sample.rest
                          ? "transparent"
                          : sample.steps
                            ? "#17614c"
                            : "#c5cfc4",
                      }}
                    >
                      {sample.rest && <Leaf size={11} />}
                    </span>
                  ))}
                </div>
                <div>
                  {ui("Active days")} · {format(walk.active)} / {format(7)}
                  {walk.typical !== null && (
                    <small>
                      {format(walk.typical)} {ui("typical steps")}
                    </small>
                  )}
                </div>
              </div>
              {!steps &&
                (plan.goal !== walk.target ? (
                  <button
                    type="button"
                    className={styles.action}
                    data-pace-save=""
                    onClick={() => {
                      settings.saveGoal(walk.target);
                      affirm({ goal: walk.target, previous: plan.goal, today });
                    }}
                  >
                    <Check size={17} />
                    {ui("Set goal ·")} {format(walk.target)}
                  </button>
                ) : (
                  <span role="status">
                    {accepted && !settings.saveError
                      ? ui("Daily goal updated")
                      : ui("Matches your daily goal")}
                  </span>
                ))}
            </>
          )}
        </div>
      )}
    </details>
  );
}
