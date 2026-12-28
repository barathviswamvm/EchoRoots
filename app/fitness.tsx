"use client";
import { displayLocale, useCopy } from "./ui";

import { useEffect, useRef, useState } from "react";
import SummaryVoice from "./summary-voice";
import {
  Clock3,
  Activity,
  Route,
  Sparkles,
  CalendarDays,
  Check,
  Leaf,
  Pencil,
  Target,
  X,
} from "lucide-react";
import {
  movement,
  challengeTarget,
  stepLength,
  stepLengthKey,
  fitnessWeek,
  maximum,
  minimum,
  planKey,
  readPlan,
  suggestGoal,
  targetDays,
  validGoal,
} from "../lib/fitness.mjs";
import { interval } from "../lib/walk.mjs";
import "./fitness.css";
import VoiceGoal from "./voice-goal";

type Props = {
  goals: boolean;
  days: Record<string, { steps: number }>;
  today: string;
  language?: string;
  active?: boolean;
  partner?: { id?: string; steps: number[]; name: string; goal: number };
  settings: ReturnType<typeof useTraining>;
};

const num = (n: number) => n.toLocaleString("en-IN");
const weekday = (key: string) =>
  new Date(key + "T12:00:00").toLocaleDateString(displayLocale(), {
    weekday: "short",
  });
const dateLabel = (key: string) =>
  new Date(key + "T12:00:00").toLocaleDateString(displayLocale(), {
    day: "numeric",
    month: "short",
  });

function Jasmine({ filled }: { filled: boolean }) {
  return (
    <svg viewBox="0 0 44 44" aria-hidden="true">
      <g
        stroke={filled ? "#fffcdf" : "#abc6b7"}
        fill={filled ? "#fff6d9" : "none"}
        strokeWidth="1.25"
        strokeLinejoin="round"
      >
        {Array.from({ length: 6 }, (_, i) => (
          <path
            key={i}
            d="M22 21 C14 14 16 6 22 2 C28 6 30 14 22 21Z"
            transform={"rotate(" + i * 60 + " 22 22)"}
          />
        ))}
      </g>
      <circle cx="22" cy="22" r="5" fill={filled ? "#ec9c45" : "#6c9280"} />
    </svg>
  );
}

export function useTraining(today: string, onGoal: (value: number) => void) {
  const [plan, update] = useState<ReturnType<typeof readPlan> | null>(null);
  const [cm, setCm] = useState(70);
  const [saveError, warn] = useState(false);
  useEffect(() => {
    const load = () => {
      try {
        update(readPlan(localStorage.getItem(planKey)));
        setCm(stepLength(localStorage.getItem(stepLengthKey)));
        warn(false);
      } catch {
        update(readPlan(null));
        warn(true);
      }
    };
    const changed = (e: StorageEvent) => {
      if (e.key === planKey || e.key === stepLengthKey || e.key === null)
        load();
    };
    load();
    window.addEventListener("storage", changed);
    window.addEventListener("amma-plan-change", load);
    return () => {
      window.removeEventListener("storage", changed);
      window.removeEventListener("amma-plan-change", load);
    };
  }, []);

  const goal = plan?.goal;
  const resting = !!today && plan?.rest === today;
  useEffect(() => {
    if (goal !== undefined) onGoal(goal);
  }, [goal, onGoal]);
  function save(next: ReturnType<typeof readPlan>) {
    update(next);
    try {
      localStorage.setItem(planKey, JSON.stringify(next));
      warn(false);
    } catch {
      warn(true);
    }
  }

  function saveGoal(value: number) {
    if (validGoal(value) && plan) save({ ...plan, goal: value });
  }
  const [editing, edit] = useState(false);
  return {
    editing,
    edit,
    plan,
    cm,
    setCm,
    saveError,
    warn,
    resting,
    save,
    saveGoal,
  };
}
export default function Fitness({
  goals,
  days,
  today,
  partner,
  language = "en",
  active: recording = false,
  settings,
}: Props) {
  const ui = useCopy();

  const [selected, select] = useState("");
  const { plan, cm, setCm, saveError, warn, resting, save } = settings;
  const goal = plan?.goal;
  if (!today || !plan || goal === undefined) return null;

  const { walk, total, previous, flowerCount, run } = fitnessWeek(
    days,
    today,
    partner?.steps,
  );
  const detail = walk.find((d) => d.key === selected) || walk[6];
  const active = walk[6];
  const peak = Math.max(
    interval,
    ...walk.map((d) => Math.max(d.steps, d.other)),
  );
  const height = (steps: number) =>
    steps ? Math.max(6, (steps / peak) * 100) + "%" : "3px";
  const achieved = flowerCount >= targetDays;
  const left = Math.max(0, interval - active.steps);
  const missed = Math.max(0, interval - active.other);
  const intro = partner
    ? "Collect a flower each day you both reach 500 steps."
    : "Walk 500 steps to grow a flower. Pair up to grow them together.";
  function challengeMessage() {
    if (achieved) return ui("Weekly challenge complete. You did it!");
    if (resting) return ui("Rest today. Your goal returns tomorrow.");
    if (active.earned) return ui("Today’s jasmine has opened.");
    if (!partner) return num(left) + ui(" more steps for today’s flower.");
    if (left)
      return num(left) + ui(" more steps for your half of today’s walk.");
    return (
      ui("You’re there.") +
      " " +
      partner.name +
      " · " +
      num(missed) +
      ui(" steps to go.")
    );
  }
  const currentGoal = resting
    ? ui("Rest day")
    : active.steps >= goal
      ? ui("Goal reached")
      : num(goal - active.steps) + ui(" steps to go");

  const { seconds, cadence, metres } = movement(days[detail.key], cm);
  const trial = challengeTarget(days, today, goal, resting);
  const distance =
    metres < 1000 ? num(metres) + " m" : (metres / 1000).toFixed(2) + " km";
  const time =
    seconds === null
      ? "—"
      : seconds < 60
        ? seconds + " s"
        : Math.floor(seconds / 60) +
          "m " +
          String(seconds % 60).padStart(2, "0") +
          "s";

  return (
    <section
      className="pace"
      id="pace"
      aria-label={ui("Walking goals and weekly activity")}
    >
      {goals ? (
        <>
          <div className="moveTrial">
            <div className="paceSettings">
              <div>
                <Target size={18} />{" "}
                <span>
                  {ui("Goal ·")} {num(goal)} {ui("steps")}
                  <small>{currentGoal}</small>
                </span>
              </div>
              <button className="paceEdit" onClick={() => settings.edit(true)}>
                <Pencil size={15} /> {ui("Edit goal")}
              </button>
              <button
                aria-pressed={resting}
                onClick={() => save({ ...plan, rest: resting ? "" : today })}
              >
                <Leaf size={16} />
                {resting ? ui("End rest day") : ui("Rest today")}
              </button>
            </div>
            {saveError && (
              <small role="alert">
                {ui(
                  "This device could not save preferences. Changes apply here until you leave.",
                )}
              </small>
            )}

            <div className="moveHeading">
              <div>
                <span className="kicker">
                  <Sparkles /> {ui("Today’s personal challenge")}
                </span>
                <h2>
                  {!trial
                    ? ui("A day to rest")
                    : active.steps >= trial.steps
                      ? ui("Challenge complete")
                      : num(trial.steps - active.steps) + ui(" steps to go")}
                </h2>
              </div>
              {trial && (
                <b>
                  {num(Math.min(active.steps, trial.steps))} /{" "}
                  {num(trial.steps)}
                </b>
              )}
            </div>
            {trial && (
              <progress
                value={Math.min(active.steps, trial.steps)}
                max={trial.steps}
                aria-label={ui("Personal challenge")}
              />
            )}
            <small>
              {!trial
                ? ui("Come back tomorrow for a fresh challenge.")
                : trial.usual
                  ? ui("Your recent median of ") +
                    num(trial.usual) +
                    ui(" steps plus 50, capped at your daily goal.")
                  : ui(
                      "Start with 500 steps or your daily goal, whichever is lower. After three active days in a week, this adapts to your walks.",
                    )}
            </small>
          </div>
          <div className="paceChallenge">
            <div className="kicker">
              {partner ? ui("Family challenge") : ui("7-day challenge")}
            </div>
            <h2>{ui("Five walks in seven days")}</h2>
            <p>
              {ui(intro)} {ui("Two days are yours to rest.")}
            </p>
            <div className="paceChain" aria-hidden="true">
              {walk.map((d) => (
                <span
                  key={d.key}
                  title={
                    dateLabel(d.key) + (d.earned ? ui(" · Flower earned") : "")
                  }
                  className={d.earned ? "grown" : ""}
                >
                  <Jasmine filled={d.earned} />
                  {d.key === today ? ui("Today") : weekday(d.key)}
                </span>
              ))}
            </div>
            <div className="paceSummary" aria-live="polite" aria-atomic="true">
              <b>
                {achieved ? <Check size={16} /> : null}
                {flowerCount} {ui("of 7 flowers")}
              </b>
              <span>
                {run === 7 ? "7+" : run} {run === 1 ? ui("day") : ui("days")}{" "}
                {partner ? ui("in a row together") : ui("in a row")}
              </span>
            </div>
            <small>{challengeMessage()}</small>
          </div>
        </>
      ) : (
        <>
          <div className="moveSummary">
            <div className="moveHeading">
              <div>
                <span className="kicker">
                  <Activity />{" "}
                  {detail.key === today
                    ? ui("Today’s walk")
                    : dateLabel(detail.key)}
                </span>
                <h2>
                  {num(detail.steps)} {ui("steps")}
                </h2>
              </div>
              {detail.steps > 0 && !recording && (
                <SummaryVoice
                  key={detail.key}
                  language={language}
                  steps={detail.steps}
                  metres={metres}
                />
              )}
            </div>
            <div className="moveStats">
              <div>
                <Clock3 />
                <span>{ui("Moving time")}</span>
                <b>{time}</b>
              </div>
              <div>
                <Route />
                <span>{ui("Est. distance")}</span>
                <b>{distance}</b>
              </div>
              <div>
                <Activity />
                <span>{ui("Steps / min")}</span>
                <b>{cadence ?? "—"}</b>
              </div>
            </div>
            <details>
              <summary>
                {ui("How we measure ·")} {cm} {ui("cm per step")}
              </summary>
              <p>
                {ui(
                  "Steps × your step length gives an estimate without GPS. Set your average by dividing the distance in centimetres by the steps you counted. The default is 70 cm. Changing it updates previous estimates too.",
                )}
              </p>
              <label>
                {ui("Step length ·")} {cm} cm
                <input
                  type="range"
                  min="25"
                  max="120"
                  value={cm}
                  onChange={(e) => {
                    const length = stepLength(e.target.value);
                    setCm(length);
                    try {
                      localStorage.setItem(stepLengthKey, String(length));
                    } catch {
                      warn(true);
                    }
                  }}
                />
              </label>
              <p>
                {ui(
                  "Moving time starts after three regular footfalls. Gaps pause the timer automatically. Steps per minute are averaged over measured intervals. Earlier walks without timing show a dash. Keep this page visible. Locking the screen or switching tabs stops tracking until you resume.",
                )}
              </p>
              <p>
                {ui(
                  "Spoken summaries use an installed voice in the guide language or English.",
                )}
              </p>
            </details>
          </div>
          <div className="paceChart">
            <div className="paceTop">
              <div>
                <span className="kicker">
                  <CalendarDays /> {ui("Last 7 days")}
                </span>
                <h2>
                  {num(total)} {ui("steps")}
                </h2>
              </div>
              <button className="paceEdit" onClick={() => settings.edit(true)}>
                <Pencil size={15} /> {ui("Edit goal")}
              </button>
            </div>
            <small>
              {previous
                ? total === previous
                  ? ui("Level with the previous 7 days")
                  : num(Math.abs(total - previous)) +
                    " " +
                    (total > previous ? ui("more") : ui("fewer")) +
                    ui(" than the previous 7 days")
                : total
                  ? ui("Tap a day for step counts")
                  : ui("Your first walk will appear here")}{" "}
              {ui("· Demo steps excluded")}
            </small>

            <div
              className="paceWeek"
              role="group"
              aria-label={ui("Select a day to read step counts")}
            >
              {walk.map((d) => (
                <button
                  key={d.key}
                  aria-pressed={detail.key === d.key}
                  onClick={() => select(d.key === today ? "" : d.key)}
                  aria-label={
                    dateLabel(d.key) +
                    ui(", you walked ") +
                    num(d.steps) +
                    ui(" steps") +
                    (partner
                      ? ", " +
                        partner.name +
                        ui(" walked ") +
                        num(d.other) +
                        ui(" steps")
                      : "") +
                    (d.earned ? ui(", flower earned") : "")
                  }
                >
                  <span className="paceBars" aria-hidden>
                    <i style={{ height: height(d.steps) }} />
                    {partner && <i style={{ height: height(d.other) }} />}
                  </span>
                  <span>{d.key === today ? ui("Today") : weekday(d.key)}</span>
                </button>
              ))}
            </div>
            <div className="paceLegend">
              <b>{dateLabel(detail.key)}</b>
              <span>
                {ui("You ·")} {num(detail.steps)}
                {partner && detail.key === today ? " / " + num(goal) : ""}
              </span>
              {partner && (
                <span>
                  {partner.name} · {num(detail.other)}
                  {detail.key === today && validGoal(partner.goal)
                    ? " / " + num(partner.goal)
                    : ""}
                </span>
              )}
            </div>
          </div>
        </>
      )}
    </section>
  );
}

export function GoalSheet({
  days,
  today,
  goal,
  saveGoal,
  onClose,
}: {
  days: Props["days"];
  today: string;
  goal: number;
  saveGoal: (n: number) => void;
  onClose: () => void;
}) {
  const ui = useCopy();

  const [draft, setDraft] = useState(String(goal));
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);

  const suggested = suggestGoal(days, today);
  const candidate = Number(draft);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  return (
    <dialog
      className="goalSheet"
      ref={dialog}
      onClose={onClose}
      aria-labelledby="paceTitle"
    >
      <form
        className="sheet"
        onSubmit={(e) => {
          e.preventDefault();
          if (!validGoal(candidate)) return;
          saveGoal(candidate);
          dialog.current?.close();
        }}
      >
        <div className="bar">
          <span className="kicker">
            <Target /> {ui("Daily goal")}
          </span>
          <button
            type="button"
            className="round"
            onClick={() => dialog.current?.close()}
            aria-label={ui("Close goal settings")}
          >
            <X />
          </button>
        </div>
        <h2 id="paceTitle">{ui("Choose your pace")}</h2>
        <VoiceGoal draft={draft} onDraft={setDraft} />
        <label>
          {ui("Steps per day")}
          <input
            ref={input}
            type="number"
            inputMode="numeric"
            min={minimum}
            max={maximum}
            step="1"
            required
            aria-describedby="paceRange"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
        </label>
        <small id="paceRange">
          {ui("Choose")} {num(minimum)} {ui("to")} {num(maximum)} {ui("steps.")}
        </small>
        <div className="paceOptions">
          {[250, 500, 1500].map((n) => (
            <button
              type="button"
              key={n}
              aria-pressed={n === candidate}
              onClick={() => setDraft(String(n))}
            >
              {num(n)}
            </button>
          ))}
        </div>
        {suggested !== null ? (
          <button
            className="paceSuggestion"
            type="button"
            onClick={() => setDraft(String(suggested))}
          >
            {ui("Use my usual pace ·")} {num(suggested)}
            <small>
              {ui(
                "Median daily steps on walk days over the last seven full days, rounded to the nearest 50.",
              )}
            </small>
          </button>
        ) : (
          <small>
            {ui(
              "After three walk days in a week, you’ll see a suggestion based on your own pace.",
            )}
          </small>
        )}
        <button className="ink" type="submit" disabled={!validGoal(candidate)}>
          {ui("Save goal")} <Check />
        </button>
      </form>
    </dialog>
  );
}
