"use client";
import { impactWords } from "./walking-impact";
import { Mic, Flag } from "lucide-react";
import { MotionRecovery, NextStory } from "./walk-focus";
import { useCopy } from "./ui";
import { HomeLandscape } from "./home-landscape";

import {
  Activity,
  AudioLines,
  ChevronRight,
  Clock3,
  Footprints,
  Languages,
  Leaf,
  Pause,
  Pencil,
  Play,
  Route,
  Sparkles,
  Sun,
  Timer,
  TrendingUp,
  MountainSnow,
} from "lucide-react";
import type useWalk from "./use-walk";
import { guides } from "../lib/guides";
import { interval, recentWeek } from "../lib/walk.mjs";
import { movement } from "../lib/fitness.mjs";
import "./dashboard.css";

export type Panel = "coach" | "workout" | "resolution" | "report";
type Walk = ReturnType<typeof useWalk>;
type Plan = {
  day: number;
  complete: number;
  target: number;
  shared: number;
  finished: boolean;
} | null;
const num = (n: number) => n.toLocaleString("en-IN");
function StepDial({
  steps,
  goal,
  language,
  rest,
}: {
  steps: number;
  goal: number;
  language: string;
  rest: boolean;
}) {
  const ui = useCopy();

  const ratio = Math.min(1, steps / goal);
  const dash = 100 * ratio;
  return (
    <div
      className="stepDial"
      role="progressbar"
      aria-label={ui("Daily step goal")}
      aria-valuemin={0}
      aria-valuenow={Math.min(steps, goal)}
      aria-valuemax={goal}
      aria-valuetext={
        rest
          ? ui("Rest day")
          : num(steps) + ui(" of ") + num(goal) + ui(" steps")
      }
    >
      <svg viewBox="0 0 192 192" aria-hidden="true">
        <g fill="none" strokeWidth="13" strokeLinecap="round">
          <path d="M 37 155 A 83.44 83.44 0 1 1 155 155" stroke="#e8d9bb" />
          {!rest && (
            <path
              d="M 37 155 A 83.44 83.44 0 1 1 155 155"
              pathLength={100}
              stroke="url(#walkPulse)"
              strokeDasharray={dash + " 100"}
            />
          )}
        </g>
        {Array.from({ length: 41 }, (_, i) => (
          <path
            key={i}
            transform={"rotate(" + (i * 6.75 - 135) + " 96 96)"}
            d={i % 5 === 0 ? "M96 25v6" : "M96 26v3"}
            stroke={i / 40 <= ratio && !rest ? "#ae3a19" : "#a99672"}
            strokeWidth="1.4"
          />
        ))}
        <defs>
          <linearGradient id="walkPulse" x1="0%" x2="80%" y1="100%" y2="10%">
            <stop stopColor="#bc411b" />
            <stop offset="1" stopColor="#f38835" />
          </linearGradient>
        </defs>
      </svg>
      <div className="numbers" data-long={steps >= 10000}>
        <Footprints />
        <b>{num(steps)}</b>
        <span lang={language}>{guides[language].steps}</span>
      </div>
      <span className="dialPct">
        {rest ? ui("Rest") : Math.floor(ratio * 100) + "%"}
      </span>
    </div>
  );
}

export function Dashboard({
  w,
  language,
  change,
  goal,
  resting,
  cm,
  open,
  edit,
  tour,
  hear,
  finish,
}: {
  w: Walk;
  language: string;
  change: (code: string) => void;
  goal: number;
  resting: boolean;
  cm: number;
  open: (panel: Panel) => void;
  edit: () => void;
  tour: () => void;
  hear?: () => void;
  finish: () => void;
}) {
  const ui = useCopy();

  const { today, day, demo, active } = w;
  const { steps, unlocked } = day;
  const guide = guides[language];
  const impact = impactWords(language);
  const half = Math.ceil(goal / 2);
  const { metres, seconds, cadence } = movement(day, cm);
  const gap = interval - (steps % interval);
  const done = steps >= goal;
  const date = today
    ? new Date(today + "T12:00:00").toLocaleDateString(
        language === "en" ? "en-GB" : language + "-IN-u-nu-latn",
        {
          weekday: "short",
          day: "numeric",
          month: "short",
        },
      )
    : "Today";
  if (!demo && w.motionIssue)
    return <MotionRecovery w={w} language={language} />;
  return (
    <section
      className="dayBoard"
      aria-label={ui("Today’s fitness")}
      data-walk-focus={active || undefined}
    >
      <div className="dayHead">
        <h1>
          {demo
            ? ui("Demo walk")
            : resting
              ? ui("Rest day")
              : active
                ? w.autoPaused
                  ? ui("Taking a break")
                  : ui("Walking now")
                : ui("Today’s walk")}
        </h1>
        <span>
          <Sun size={16} />
          {demo ? ui("Simulated") : date}
        </span>
      </div>
      <div className="dayBody">
        <div className="dayData">
          <StepDial
            steps={steps}
            goal={goal}
            language={language}
            rest={resting}
          />
          <div className="dayMetrics">
            <button
              className="goalEdit"
              disabled={demo}
              onClick={edit}
              aria-label={demo ? ui("Demo goal") : ui("Change daily goal")}
            >
              {ui("Goal ·")} {num(goal)} {!demo && <Pencil size={13} />}
            </button>
            <div>
              <Route />
              <span>{ui("Est. distance")}</span>
              <b>
                {metres < 1000
                  ? num(metres) + " m"
                  : (metres / 1000).toFixed(2) + " km"}
              </b>
            </div>
            <div>
              <Clock3 />
              <span>{ui("Moving time")}</span>
              <b>
                {seconds === null
                  ? "—"
                  : Math.floor(seconds / 60) +
                    ":" +
                    String(seconds % 60).padStart(2, "0")}
              </b>
            </div>
            <div>
              <Activity />
              <span>{ui("Steps / min")}</span>
              <b>{cadence ?? "—"}</b>
            </div>
          </div>
        </div>
        <div className="storyMark" lang={language}>
          {resting ? <Leaf /> : <AudioLines />}
          {resting
            ? ui("Take it easy. Your goal returns tomorrow.")
            : done
              ? guide.goal
              : !demo
                ? (steps < half
                    ? impact.half + " · " + num(half)
                    : impact.left + " · " + num(goal - steps)) +
                  " " +
                  ui("steps")
                : steps === 0
                  ? guide.intro
                  : steps % interval === 0
                    ? guide.unlocked
                    : gap +
                      " " +
                      (language === "en" && !unlocked.length
                        ? ui("steps to your first story")
                        : guide.more)}
        </div>
        {!demo && !resting && !active && (
          <button
            className="voiceShortcut"
            type="button"
            data-voice-shortcut=""
            onClick={edit}
          >
            <Mic size={17} />
            {impact.voice}
          </button>
        )}
        {active && (
          <NextStory
            language={language}
            gap={gap}
            hear={hear}
            voice={() => open("workout")}
          />
        )}
        <div className="walkbuttons">
          {demo ? (
            <>
              <button className="primary" lang={language} onClick={w.simulate}>
                <Footprints />
                {done ? ui("Replay demo") : "+500 " + guide.steps}
              </button>
              <button onClick={w.toggleDemo} lang={language}>
                {guide.exit}
              </button>
            </>
          ) : (
            <>
              <button
                className="primary"
                lang={language}
                disabled={w.loading || !today}
                data-walk-action={active ? "pause" : "start"}
                onClick={active ? w.pause : w.start}
              >
                {active ? <Pause fill="currentColor" /> : <Footprints />}
                {w.loading
                  ? ui("Connecting…")
                  : active
                    ? guide.pause
                    : steps
                      ? guide.resume
                      : guide.start}
              </button>
              {active && (
                <button
                  type="button"
                  className="freeWalk"
                  data-walk-action="finish"
                  onClick={finish}
                >
                  <Flag size={17} />
                  {ui("Finish")}
                </button>
              )}
              {!active && !w.loading && (
                <button
                  className="freeWalk"
                  onClick={() => open("workout")}
                  disabled={!today}
                >
                  <Timer />
                  {ui("Guided workout")}
                </button>
              )}
            </>
          )}
        </div>
      </div>
      <div className="dayLandscape">
        {language !== "en" && <HomeLandscape language={language} />}
        <label className="guidePicker">
          <Languages size={17} />
          <span lang={language}>{guide.native}</span>
          <span aria-hidden>⌄</span>
          <select
            aria-label={ui("App language and walking guide")}
            value={language}
            onChange={(e) => change(e.target.value)}
          >
            {Object.entries(guides).map(([code, g]) => (
              <option key={code} value={code}>
                {g.native}
                {code !== "en" ? " · " + g.name : ""}
              </option>
            ))}
          </select>
        </label>
        {!demo && !active && (
          <button
            className="launchTour"
            aria-label={ui("Walk with Amma in 60 seconds")}
            onClick={tour}
          >
            <span>
              <Play size={13} fill="currentColor" />
            </span>
            <em>{ui("How it works")}</em> <b>{ui("60s tour")}</b>
          </button>
        )}
      </div>
    </section>
  );
}

export function PlanRow({
  days,
  today,
  open,
  plan,
  rest,
}: {
  days: Walk["days"];
  today: string;
  open: (panel: Panel) => void;
  plan: Plan;
  rest: boolean;
}) {
  const ui = useCopy();

  const week = today
    ? recentWeek(today).map((key) => days[key]?.steps || 0)
    : [0, 0, 0, 0, 0, 0, 0];
  const total = week.reduce((sum, n) => sum + n, 0);
  const peak = Math.max(1, ...week);
  return (
    <section className="dayPlans" aria-label={ui("Your training")}>
      <button className="dayCoach" onClick={() => open("coach")}>
        <i>
          <Sparkles />
        </i>
        <span>
          <strong>{ui("My AI coach")}</strong>
          <small>
            {rest
              ? ui("Plan after your rest day")
              : ui("Find a goal for today")}
          </small>
        </span>
        <ChevronRight />
      </button>
      <button className="dayMonth" onClick={() => open("resolution")}>
        <i>
          <MountainSnow />
        </i>
        <span>
          <strong>{ui("30-day challenge")}</strong>
          <small>
            {!plan
              ? ui("Build a family walking habit")
              : plan.finished
                ? num(plan.complete) + ui(" walk days · See results")
                : ui("Day ") +
                  plan.day +
                  " · " +
                  (plan.target
                    ? num(plan.target) + ui(" steps")
                    : ui("Rest day"))}
          </small>
        </span>
        <ChevronRight />
      </button>
      <button className="dayWeekly" onClick={() => open("report")}>
        <i>
          <TrendingUp />
        </i>
        <span>
          <strong>{ui("Weekly report")}</strong>
          <small>
            {total
              ? num(total) + ui(" steps in 7 days")
              : ui("Compare your last two weeks")}
          </small>
        </span>
        {total > 0 ? (
          <span className="miniWeek" aria-hidden>
            {week.map((n, i) => (
              <i
                key={i}
                style={{ height: Math.max(8, (100 * n) / peak) + "%" }}
              />
            ))}
          </span>
        ) : (
          <ChevronRight />
        )}
      </button>
    </section>
  );
}
