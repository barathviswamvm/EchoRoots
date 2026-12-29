"use client";
import { welcomeCopy } from "../lib/welcome-copy";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowRight,
  CirclePlay,
  Clock3,
  Footprints,
  Heart,
  Pause,
  Play,
  RotateCcw,
  Smartphone,
  UserRound,
  X,
} from "lucide-react";
import { LanguageControl, useLanguage } from "./ui";
import { storyFor } from "../lib/family-stories";
import beside from "../lib/beside-copy.json";
import labels from "../lib/orientation.json";
import {
  fitnessWeek,
  minimum,
  maximum,
  planKey,
  readPlan,
  validGoal,
} from "../lib/fitness.mjs";
import { clockKey, elapsed, readClock } from "../lib/solo-clock.mjs";
import type useWalk from "./use-walk";
import "./first-walk.css";
import PracticeReply from "./practice-reply";
import meet from "../lib/meet-halfway.json";

type Walk = ReturnType<typeof useWalk>;
const profileKey = "amma:local-name:v1";
const guides = {
  amma: ["Amma mode", "Start walking", "Keep this screen visible as you walk"],
  walk: ["Today", "Start walking", "Keep this screen visible as you walk"],
  together: ["Together", "Walk with family", ""],
  journal: [
    "Memories",
    "New story",
    "Record a voice note to put it first on your next walk. Save separate replies after a family call.",
  ],
  garden: [
    "Garden",
    "Preview growth",
    "Walk 500 steps in a day to grow a flower. Nothing wilts on a day off.",
  ],
  insights: [
    "Insights",
    "Edit goal",
    "Pick a comfortable number. Every 500 steps still unlocks a story, whatever goal you choose.",
  ],
  relay: [
    "Family relay",
    "Try demo",
    "Walk 500 steps each to share a story across 1,000 steps. You can walk at different times.",
  ],
  ask: ["Ask", "Ask a story", "Hear the answer in Amma’s own recording."],
  studio: [
    "Studio",
    "Make a family reel",
    "Make a film from your walks, write a letter or choose a challenge for tomorrow.",
  ],
};
const words = (lang: string) =>
  labels[lang as keyof typeof labels] || labels.en;
type Timer = { start: number; end: number | null };
export function Halfway({
  language,
  copy,
}: {
  language: string;
  copy: (s: string) => string;
}) {
  const sample = storyFor(language);
  const audio = useRef<HTMLAudioElement>(null);
  const [activeWord, setActiveWord] = useState(-1);
  const [recording, setRecording] = useState(false);
  const [buffering, setBuffering] = useState(false);
  const [playing, setPlaying] = useState(false),
    [heard, mark] = useState(false),
    [progress, setProgress] = useState(0),
    [error, warn] = useState(false);
  useEffect(() => {
    const el = audio.current;
    return () => el?.pause();
  }, []);
  useEffect(() => {
    if (!heard) return;
    // The reply preview expands above both actions. Keep the note and
    // both ways to walk in view without moving keyboard focus.
    const preview = audio.current?.closest(".halfPreview");
    const choices = preview?.parentElement?.querySelector(".homeChoices");
    const dialog = preview?.closest("dialog");
    if (!preview || !choices || !dialog) return;
    const top = preview.getBoundingClientRect().top;
    const bottom = choices.getBoundingClientRect().bottom;
    const panel = dialog.getBoundingClientRect();
    const shift = Math.min(bottom - panel.bottom + 12, top - panel.top - 12);
    if (shift > 0) dialog.scrollTop += shift;
  }, [heard]);
  if (!sample) return null;
  const label = welcomeCopy(language);

  return (
    <div className="halfPreview" data-heard={heard}>
      <div className="meetProgress">
        {[sample.mom, copy("You")].map((who, i) => (
          <div key={i} className="meetSide">
            <svg aria-hidden="true" width="46" height="46" viewBox="0 0 46 46">
              <circle
                cx="23"
                cy="23"
                r="19"
                fill="none"
                stroke="#d8ddcb"
                strokeWidth="5"
              />
              <circle
                cx="23"
                cy="23"
                r="19"
                fill="none"
                stroke={i ? "#b8491d" : "#176353"}
                strokeWidth="5"
                transform="rotate(-90 23 23)"
                pathLength="100"
                strokeDasharray={i && !heard ? "49.93 100" : "50 100"}
                strokeLinecap="round"
              />
              <circle
                cx="23"
                cy="23"
                r="3.2"
                fill={i ? "#b8491d" : "#176353"}
              />
            </svg>
            <div>
              <strong>{who}</strong>
              <span>
                {i ? (heard ? "750" : "749") + " / 1,500" : "175 / 350"}
              </span>
            </div>
          </div>
        ))}
        <Heart
          aria-hidden="true"
          size={19}
          fill={heard ? "currentColor" : "none"}
        />
      </div>
      <button
        disabled={recording}
        aria-busy={buffering}
        type="button"
        data-start="message"
        onClick={() => {
          const el = audio.current;
          if (!el) return;
          if (!el.paused) {
            el.pause();
            return;
          }
          el.closest(".halfPreview")
            ?.querySelector<HTMLAudioElement>(".meetReply audio")
            ?.pause();
          warn(false);
          if (el.error) el.load();
          setBuffering(true);
          void el.play().catch((cause) => {
            setBuffering(false);
            if (cause?.name !== "AbortError") warn(true);
          });
        }}
        aria-pressed={playing}
      >
        <span className="halfPlay">
          {playing ? (
            <Pause size={18} />
          ) : (
            <Play size={18} fill="currentColor" />
          )}
        </span>
        <span className="halfInfo">
          <strong>
            {playing
              ? copy("Pause")
              : heard
                ? progress
                  ? copy("Play")
                  : copy("Replay")
                : (meet[language as keyof typeof meet] ?? meet.en)[0]}
          </strong>
          <span>
            {label.sample} · {Math.ceil(sample.seconds)}s
          </span>
        </span>
        <span className="halfBadge">
          {buffering ? "…" : heard ? "50%" : "+1"}
        </span>
        <i style={{ width: progress + "%" }} />
      </button>
      <audio
        ref={audio}
        preload="none"
        src={sample.audio}
        onPlaying={() => {
          setBuffering(false);
          if (
            !heard &&
            !window.matchMedia("(prefers-reduced-motion: reduce)").matches
          )
            navigator.vibrate?.(24);
          mark(true);
          setPlaying(true);
        }}
        onPause={() => {
          setBuffering(false);
          setPlaying(false);
        }}
        onError={() => {
          setBuffering(false);
          setPlaying(false);
          warn(true);
        }}
        onEnded={() => setProgress(0)}
        onTimeUpdate={(e) => {
          const a = e.currentTarget;
          setActiveWord(
            a.ended
              ? -1
              : sample.words.findIndex(
                  (w) => w.start <= a.currentTime && a.currentTime < w.end,
                ),
          );
          if (a.duration && !a.ended)
            setProgress((100 * a.currentTime) / a.duration);
        }}
      />
      <span className="meetLabel">
        {copy("Simulated steps · Nothing saved")}
      </span>
      {error && (
        <small role="alert">
          {copy("Sample unavailable. Check your connection.")}
        </small>
      )}
      {(heard || error) && (
        <div className="halfCaption" lang={language}>
          {sample.words.map((w, i) => (
            <span key={i} data-now={playing && activeWord === i}>
              {w.text}{" "}
            </span>
          ))}
        </div>
      )}
      {heard && (
        <PracticeReply
          language={language}
          label={copy("Record a reply")}
          pause={() => audio.current?.pause()}
          lock={setRecording}
        />
      )}
    </div>
  );
}
function Panel({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const { copy } = useLanguage();
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="firstPanel"
      aria-labelledby="firstTitle"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <div className="firstTop">
        <h2 id="firstTitle">{title}</h2>
        <button className="round" aria-label={copy("Close")} onClick={close}>
          <X size={19} />
        </button>
      </div>
      {children}
    </dialog>
  );
}
function WalkProfile({
  walk,
  name,
  save,
  goal,
  close,
}: {
  walk: Walk;
  name: string;
  save: (name: string, goal: number) => void;
  goal: number;
  close: () => void;
}) {
  const { copy: ui, language } = useLanguage();
  const [draft, set] = useState(name),
    [target, change] = useState(String(goal)),
    [error, warn] = useState(false);
  const week = walk.today
    ? fitnessWeek(walk.days, walk.today, undefined)
    : null;
  return (
    <Panel title={words(language).profile} close={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!validGoal(Number(target))) return;
          try {
            save(draft.trim(), Number(target));
            close();
          } catch {
            warn(true);
          }
        }}
      >
        <div className="firstStats">
          <span>
            <Footprints />
            {ui("Last 7 days")}
          </span>
          <b>
            {week?.total.toLocaleString("en-IN")} {ui("steps")}
          </b>
          <div>
            {week?.walk.map((d) => (
              <span
                key={d.key}
                title={d.key + " · " + d.steps}
                aria-label={d.key + " · " + d.steps + " " + ui("steps")}
                role="img"
                style={{ height: 4 + Math.min(1, d.steps / goal) * 28 + "px" }}
              />
            ))}
          </div>
          <div className="profileDays">
            {week?.walk.map((d) => (
              <b key={d.key}>{new Date(d.key + "T12:00:00").getDate()}</b>
            ))}
          </div>
        </div>
        <label>
          {ui("Your nickname")} · {ui("On this device")}
          <input
            type="text"
            autoComplete="off"
            maxLength={26}
            value={draft}
            onChange={(e) => set(e.target.value)}
          />
        </label>
        <label>
          {ui("Daily step goal")}
          <input
            type="number"
            required
            inputMode="numeric"
            min={minimum}
            max={maximum}
            value={target}
            onChange={(e) => change(e.target.value)}
          />
        </label>
        <LanguageControl />
        {error && (
          <p role="alert">
            {ui("Preferences couldn’t be saved on this device.")}
          </p>
        )}
        <button className="primary">
          {ui("Save on this device")} <ArrowRight size={18} />
        </button>
      </form>
    </Panel>
  );
}
function PageFilm({
  page,
  close,
}: {
  page: keyof typeof guides;
  close: () => void;
}) {
  const { language, copy: ui } = useLanguage(),
    [heading, action, note] = guides[page];
  const [error, warn] = useState(false);
  return (
    <Panel title={ui(heading)} close={close}>
      <div className="firstFilm">
        {error ? (
          <p role="alert">{ui("Sample unavailable. Check your connection.")}</p>
        ) : (
          <video
            src={"/guide/" + language + "-" + page + ".mp4"}
            muted
            playsInline
            controls
            autoPlay
            aria-label={ui(heading) + " · " + words(language).guide}
            onError={() => warn(true)}
          />
        )}
        <div>
          <small>{ui("Simulated steps · Nothing saved")}</small>
          <h3>
            {page === "together"
              ? beside[language as keyof typeof beside].demo
              : ui(action)}
          </h3>
          <p>{page === "together" ? words(language).modes : ui(note)}</p>
          <button className="primary" onClick={close}>
            {ui("Done")} <ArrowRight size={16} />
          </button>
        </div>
      </div>
    </Panel>
  );
}
export function ParentFilm() {
  const { language } = useLanguage();
  const [show, set] = useState(false);
  return (
    <>
      <button className="parentGuide" onClick={() => set(true)}>
        <CirclePlay size={22} />
        {words(language).guide}
      </button>
      {show && <PageFilm page="amma" close={() => set(false)} />}
    </>
  );
}
export function WalkTools({
  walk,
  tab,
  goal,
  onGoal,
}: {
  walk: Walk;
  tab: string;
  goal: number;
  onGoal: (v: number) => void;
}) {
  const { language, copy: ui } = useLanguage(),
    text = words(language);
  const [panel, open] = useState<"film" | "profile" | "time" | null>(null),
    [name, setName] = useState("");
  const [timer, update] = useState<Timer | null>(null),
    [now, tick] = useState(0),
    [error, warn] = useState(false);
  const active = timer && timer.end === null;
  useEffect(() => {
    function read() {
      try {
        setName((localStorage.getItem(profileKey) || "").slice(0, 26));
        update(readClock(localStorage.getItem(clockKey)));
        tick(Date.now());
      } catch {}
    }
    read();
    window.addEventListener("storage", read);
    return () => window.removeEventListener("storage", read);
  }, []);
  useEffect(() => {
    if (!active) return;
    const refresh = () => tick(Date.now());
    const id = setInterval(refresh, 1000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [active]);
  useEffect(() => open(null), [tab]);
  useEffect(() => {
    const openTimer = () => open("time");
    window.addEventListener("amma:solo-timer", openTimer);
    return () => window.removeEventListener("amma:solo-timer", openTimer);
  }, []);
  function save(n: string, g: number) {
    const plan = readPlan(localStorage.getItem(planKey));
    if (n) localStorage.setItem(profileKey, n);
    else localStorage.removeItem(profileKey);
    localStorage.setItem(planKey, JSON.stringify({ ...plan, goal: g }));
    setName(n);
    onGoal(g);
    window.dispatchEvent(new Event("amma-plan-change"));
  }
  function write(t: Timer | null) {
    try {
      if (t) localStorage.setItem(clockKey, JSON.stringify(t));
      else localStorage.removeItem(clockKey);
      warn(false);
      update(t);
      tick(Date.now());
    } catch {
      warn(true);
    }
  }
  const close = () => open(null);
  const page = Object.hasOwn(guides, tab)
    ? (tab as keyof typeof guides)
    : "walk";
  return (
    <>
      {!(tab === "walk" && (walk.active || walk.motionIssue)) && (
        <div className="firstBar">
          <button aria-label={text.profile} onClick={() => open("profile")}>
            <UserRound size={16} />
            <span dir="auto">{name || text.profile}</span>
          </button>
          {tab !== "conversation" &&
            tab !== "future" &&
            tab !== "childhood" && (
              <button onClick={() => open("film")}>
                <CirclePlay size={17} />
                {text.guide}
              </button>
            )}
        </div>
      )}
      {active && (
        <button className="clockRunning" onClick={() => open("time")}>
          <Clock3 size={17} />
          {text.timer} · {elapsed(timer, now)} <span>{ui("Finish")}</span>
        </button>
      )}
      {tab === "walk" &&
        !walk.demo &&
        !walk.active &&
        !walk.motionIssue &&
        !active && (
          <div className="soloHint">
            <Smartphone size={15} />
            <span>{text.hint}</span>
            <button onClick={() => open("time")}>
              <Clock3 size={15} /> {text.timer}
            </button>
          </div>
        )}
      {panel === "profile" && (
        <WalkProfile
          walk={walk}
          name={name}
          goal={goal}
          close={close}
          save={save}
        />
      )}
      {panel === "film" && <PageFilm page={page} close={close} />}
      {panel === "time" && (
        <Panel title={text.timer} close={close}>
          <p>{text.explain}</p>
          <div className="clockRead">
            <small>{ui("Elapsed")}</small>
            <strong>{timer ? elapsed(timer, now) : "00:00:00"}</strong>
          </div>
          {error && (
            <p role="alert">
              {ui("Preferences couldn’t be saved on this device.")}
            </p>
          )}
          {active ? (
            <>
              <button
                className="primary"
                onClick={() =>
                  write({ ...timer, end: Math.max(timer.start, Date.now()) })
                }
              >
                {ui("Finish")}
              </button>
              <button className="firstDismiss" onClick={close}>
                {ui("Close")}
              </button>
            </>
          ) : (
            <button
              className="primary"
              onClick={() => {
                write({ start: Date.now(), end: null });
              }}
            >
              {timer ? <RotateCcw size={16} /> : <Play size={16} />}{" "}
              {ui("Start walking")}
            </button>
          )}
          {timer?.end && (
            <button
              className="firstDismiss"
              onClick={() => {
                write(null);
                close();
              }}
            >
              {ui("Done")}
            </button>
          )}
        </Panel>
      )}
    </>
  );
}
