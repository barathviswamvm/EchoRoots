"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Check, Footprints, Leaf, Sparkles, X } from "lucide-react";
import {
  coachWeek,
  coachOptions,
  paceNames,
  durations,
  tips,
  validatePick,
} from "../lib/coach.mjs";
import { operations, type ProofItem } from "./proof";
import type { Days } from "./use-walk";
import "./coach.css";

type Props = {
  days: Days;
  today: string;
  goal: number;
  resting: boolean;
  onGoal: (n: number) => void;
  onWorkout: (minutes: number) => void;
  onClose: () => void;
};
const num = (n: number) => n.toLocaleString("en-IN");
type Pick = { choice: "comfort" | "full"; tip: keyof typeof tips };
type Pace = keyof typeof paceNames;

function Plan({ days, today, goal, onWorkout, onGoal }: Props) {
  const [pace, changePace] = useState<Pace>("steady");
  const [minutes, changeMinutes] = useState(10);
  const [ai, choose] = useState<(Pick & { timing?: ProofItem }) | null>(null);
  const [pending, requesting] = useState(false);
  const [failed, fail] = useState(false);
  const [saved, save] = useState<number | null>(null);
  const [originalGoal, setBaseline] = useState(goal);
  const { week, median, active } = coachWeek(days, today);
  const summary = { goal: originalGoal, median, active, pace, minutes };
  const options = coachOptions(summary);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  const current = days[today]?.steps || 0;
  // If the dashboard changes the baseline in another tab, discard the old
  // answer. An accepted plan keeps its own baseline for the success state.
  useEffect(() => {
    if (goal !== originalGoal && goal !== saved) {
      reset();
      save(null);
      setBaseline(goal);
    }
  }, [goal, originalGoal, saved]);
  function reset() {
    controller.current?.abort();
    choose(null);
    fail(false);
    requesting(false);
  }
  async function personalize() {
    reset();
    const abort = new AbortController();
    controller.current = abort;
    const timeout = setTimeout(() => {
      abort.abort();
      requesting(false);
      fail(true);
    }, 17000);
    abort.signal.addEventListener("abort", () => clearTimeout(timeout), {
      once: true,
    });
    requesting(true);
    try {
      const response = await fetch("/api/coach", {
        method: "POST",
        headers: {
          "x-echo-request": "story",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ consent: true, ...summary }),
        signal: abort.signal,
      });
      if (!response.ok) throw Error();
      const pick = validatePick(await response.json());
      if (!pick) throw Error();
      if (!abort.signal.aborted)
        choose({
          ...pick,
          timing: operations(response).find(
            (op) => op.service === "Sarvam 105B",
          ),
        });
    } catch {
      if (!abort.signal.aborted) fail(true);
    } finally {
      clearTimeout(timeout);
      if (!abort.signal.aborted) requesting(false);
    }
  }
  if (!options)
    return <p>Open the coach again when your walk history is ready.</p>;
  const choice: Pick = ai ?? (options as Pick);
  const alternate = options[choice.choice === "full" ? "comfort" : "full"];
  const target = options[choice.choice];
  const peak = Math.max(1, ...week);
  const confirmed = goal === target;
  const changed = saved === goal && confirmed;
  return (
    <>
      <div className="cwHistory">
        <div>
          <h2 id="cwTitle">Find your stride</h2>
          <span>
            {active} of 7 days walked
            {median !== null ? " · " + num(median) + " typical steps" : ""}
          </span>
        </div>
        <div
          className="cwBars"
          role="img"
          aria-label={
            "Last seven full days, oldest first. Steps " + week.join(", ")
          }
        >
          {week.map((n, i) => (
            <i
              key={i}
              style={{
                height: Math.max(4, Math.round((n / peak) * 38)),
                background: n
                  ? n === peak
                    ? "#b84516"
                    : "#367665"
                  : "#d9dbcc",
              }}
            />
          ))}
        </div>
      </div>
      {!changed && (
        <>
          <fieldset>
            <legend>Today’s effort</legend>
            <div>
              {(Object.keys(paceNames) as Pace[]).map((key) => (
                <button
                  key={key}
                  aria-pressed={pace === key}
                  onClick={() => {
                    if (key !== pace) {
                      reset();
                      changePace(key);
                    }
                  }}
                >
                  {paceNames[key]}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>Time for this walk</legend>
            <div>
              {durations.map((n) => (
                <button
                  key={n}
                  aria-pressed={minutes === n}
                  onClick={() => {
                    if (minutes !== n) {
                      reset();
                      changeMinutes(n);
                    }
                  }}
                >
                  {n} min
                </button>
              ))}
            </div>
          </fieldset>
        </>
      )}
      <div className="cwTarget">
        <div className="cwLabel">
          {ai ? (
            <>
              <Sparkles size={16} /> Sarvam 105B{" "}
              {ai.timing ? " · " + Math.round(ai.timing.ms) + " ms" : ""}
            </>
          ) : (
            <>
              <Footprints size={16} /> On this device
            </>
          )}
        </div>
        <div className="cwAmount" aria-live="polite" aria-atomic="true">
          <strong>{num(target)}</strong> steps a day
        </div>
        <progress
          value={Math.min(current, target)}
          max={target}
          aria-label="Today’s steps toward this plan"
        />
        <div className="cwToday">
          {num(current)} today{" "}
          <span>
            {current >= target
              ? "Target reached"
              : num(target - current) + " to go"}
          </span>
        </div>
        <p>{tips[choice.tip]}</p>
      </div>
      {!changed && (
        <>
          <div className="cwWhy">
            {median === null
              ? "We start at 500 steps or less until you’ve walked on three days in a week."
              : "Based on your median walk over the last seven full days. Only Build up can raise your goal, by at most 5%."}
          </div>
          {ai ? (
            <details className="cwExplain">
              <summary>How Sarvam chose this plan</summary>
              <p>
                {target === alternate
                  ? "Your daily target stayed fixed. Sarvam picked a habit tip."
                  : "Sarvam picked " +
                    num(target) +
                    " steps from two options (" +
                    num(options.comfort) +
                    " and " +
                    num(options.full) +
                    ") and selected a habit tip."}{" "}
                It saw your goal, walk day count, median, effort and available
                time. Individual days and voice notes stayed private.
              </p>
            </details>
          ) : (
            <div className="cwConsent">
              <button disabled={pending} onClick={personalize}>
                <Sparkles size={16} />
                {pending
                  ? "Planning your walk…"
                  : failed
                    ? "Try Sarvam again"
                    : "Personalize with Sarvam"}
              </button>
              <small>
                Shares your goal, walk day count, median and choices with Sarvam
                for this request.
              </small>
              {failed && (
                <small role="status">
                  Couldn’t reach the coach. Your on-device plan is ready.
                </small>
              )}
            </div>
          )}
        </>
      )}
      <div className="cwActions">
        {confirmed ? (
          <div className="cwSaved" role="status">
            <Check size={17} />
            {changed ? "Daily goal updated" : "Matches your daily goal"} ·{" "}
            {num(goal)} steps
          </div>
        ) : (
          <>
            <button
              className="cwApply"
              disabled={pending}
              onClick={() => {
                save(target);
                onGoal(target);
              }}
            >
              Set goal · {num(target)} steps
            </button>
            <small>
              Replaces your daily goal of {num(goal)} until you change it.
            </small>
          </>
        )}
        <button className="cwGo" onClick={() => onWorkout(minutes)}>
          View {minutes} min workout <ArrowRight size={17} />
        </button>
      </div>
    </>
  );
}
export default function Coach(props: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      className="cwCoach"
      ref={ref}
      aria-labelledby="cwTitle"
      onCancel={props.onClose}
    >
      <div className="cwTop">
        <span className="kicker">
          <Sparkles /> Walking coach
        </span>
        <button aria-label="Close coach" onClick={props.onClose}>
          <X size={20} />
        </button>
      </div>
      {props.resting ? (
        <div className="cwRest">
          <Leaf size={38} />
          <h2 id="cwTitle">A day to rest</h2>
          <p>
            Your goal is on hold. Come back tomorrow for a fresh plan. Your walk
            history stays right here.
          </p>
          <button className="cwApply" onClick={props.onClose}>
            Keep my rest day
          </button>
        </div>
      ) : props.today ? (
        <Plan key={props.today} {...props} />
      ) : (
        <h2 id="cwTitle">Loading your week…</h2>
      )}
    </dialog>
  );
}
