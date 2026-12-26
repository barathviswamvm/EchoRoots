"use client";
import { useCopy } from "./ui";

import { useEffect, useRef, useState } from "react";
import {
  Activity,
  ArrowRight,
  Check,
  ChevronRight,
  Footprints,
  Minus,
  Plus,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  UsersRound,
  X,
} from "lucide-react";
import {
  createStepCheck,
  compareCounts,
  parseManualCount,
} from "../lib/device-check.mjs";
import "./device-check.css";

const issues = {
  phone: "Open this page on a phone with motion sensors using HTTPS.",
  denied:
    "Motion access is off. Allow it in your browser settings, then try again.",
  signal: "No motion readings. Check motion access or try another phone.",
  timeout: "The check timed out. Start again when you have time to walk.",
  hidden:
    "The check stopped when you left this page. Keep it open and try again.",
};
type Issue = keyof typeof issues;
type Stage =
  "intro" | "connecting" | "ready" | "walking" | "review" | "result" | Issue;
type Motion = typeof DeviceMotionEvent & {
  requestPermission?: () => Promise<string>;
};

function PhoneArt() {
  return (
    <svg className="dcArt" viewBox="0 0 148 148" fill="none" aria-hidden="true">
      <circle cx="82" cy="76" r="64" fill="#f8cd85" />
      <circle cx="82" cy="76" r="54" stroke="#ffe8b3" strokeWidth="2" />
      <g transform="rotate(12 82 76)">
        <rect
          x="49"
          y="18"
          width="64"
          height="111"
          rx="13"
          fill="#733c1b"
          opacity=".22"
          transform="translate(4 4)"
        />
        <rect x="49" y="18" width="64" height="111" rx="13" fill="#153f38" />
        <rect x="53" y="22" width="56" height="103" rx="10" fill="#fffaf0" />
        <path
          d="M74 26h14M73 120h16"
          stroke="#153f38"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d="M81 47a24 24 0 1 1-21 12"
          stroke="#ce541e"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d="M64 54a24 24 0 0 1 10-6"
          stroke="#e4b571"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <Footprints x="67" y="57" width="28" height="28" stroke="#22594d" />
        <path
          d="M70 105h22M74 110h14"
          stroke="#8dac9c"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </g>
      <path
        d="M15 62h12l5-13 7 27 7-22 4 8h8m51 21h8l4-11 7 23 5-12h13"
        stroke="#ac3e17"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function DeviceCheck({
  close,
  onPair,
}: {
  close: () => void;
  onPair: () => void;
}) {
  const ui = useCopy();

  const modal = useRef<HTMLDialogElement>(null);
  const session = useRef<AbortController | null>(null);
  const checker = useRef<ReturnType<typeof createStepCheck> | null>(null);
  const [stage, setStage] = useState<Stage>("intro");
  const [measured, setMeasured] = useState(0);
  const [manual, setManual] = useState("20");
  const input = parseManualCount(manual);
  const result = compareCounts(measured, input);
  const issue = stage in issues ? issues[stage as Issue] : null;
  const waiting = stage === "connecting";
  const walking = stage === "walking";
  const comparing = stage === "review" || stage === "result";

  function stop() {
    session.current?.abort();
    session.current = null;
    checker.current = null;
  }

  function fail(cause: Issue) {
    stop();
    setStage(cause);
  }

  useEffect(() => {
    const dialog = modal.current!;
    dialog.showModal();
    const interrupt = () => {
      if (session.current) fail("hidden");
    };
    const hide = () => {
      if (document.hidden) interrupt();
    };
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("pagehide", interrupt);
    return () => {
      stop();
      window.removeEventListener("pagehide", interrupt);
      document.removeEventListener("visibilitychange", hide);
      dialog.close();
    };
  }, []);

  useEffect(() => {
    modal.current?.scrollTo(0, 0);
  }, [stage]);

  async function connect() {
    stop();
    setMeasured(0);
    setManual("20");
    const sensor = window.DeviceMotionEvent as Motion;
    if (!window.isSecureContext || !sensor) return fail("phone");
    const current = new AbortController();
    session.current = current;
    const { signal } = current;
    setStage("connecting");
    try {
      const permission = sensor.requestPermission
        ? await sensor.requestPermission()
        : "granted";
      if (signal.aborted) return;
      if (permission !== "granted") return fail("denied");
      if (document.hidden) return fail("hidden");
      const check = createStepCheck(performance.now());
      checker.current = check;
      const watch = window.setInterval(() => {
        if (signal.aborted) return;
        const state = check.status(performance.now());
        if (state === "timeout" || state === "signal") fail(state);
      }, 500);
      signal.addEventListener("abort", () => clearInterval(watch), {
        once: true,
      });
      window.addEventListener(
        "devicemotion",
        (event) => {
          if (signal.aborted || document.hidden) return;
          if (check.read(event, performance.now()) === "ready")
            setStage("ready");
        },
        { signal },
      );
    } catch {
      if (!signal.aborted) fail("denied");
    }
  }

  function start() {
    const signal = session.current?.signal;
    if (!signal || !checker.current?.start(performance.now()))
      return fail("signal");
    setStage("walking");
    void navigator.wakeLock
      ?.request("screen")
      .then((lock) => {
        const release = () => {
          void lock.release().catch(() => {});
        };
        if (signal.aborted) release();
        else signal.addEventListener("abort", release, { once: true });
      })
      .catch(() => {});
  }

  function finish() {
    const count = checker.current?.finish(performance.now());
    if (count == null) return fail("signal");
    stop();
    setMeasured(count);
    setStage("review");
  }

  const title = issue
    ? "Motion unavailable"
    : waiting
      ? "Checking motion…"
      : stage === "ready"
        ? "Sensor ready"
        : walking
          ? "Count as you walk"
          : stage === "review"
            ? "How many did you count?"
            : stage === "result"
              ? "Your comparison"
              : "Count 20 steps";
  return (
    <dialog
      ref={modal}
      className="dcCheck"
      aria-labelledby="dcName"
      onCancel={(e) => {
        e.preventDefault();
        stop();
        close();
      }}
    >
      <div className="dcTop">
        <span id="dcName">
          <Smartphone size={17} aria-hidden="true" /> {ui("Phone check")}
        </span>
        <button
          aria-label={ui("Close phone check")}
          onClick={() => {
            stop();
            close();
          }}
        >
          <X size={20} />
        </button>
      </div>
      <div
        className={
          "dcScene" + (walking || stage === "ready" ? " dcActive" : "")
        }
      >
        <div>
          <h2 role="status">{ui(title)}</h2>
          {walking || stage === "ready" ? (
            <span className="dcSignal">
              <Activity size={18} aria-hidden="true" /> {ui("Sensor connected")}
            </span>
          ) : !comparing && !issue ? (
            <p>{ui("Compare your count with this phone.")}</p>
          ) : null}
        </div>
        {!comparing && <PhoneArt />}
      </div>
      <div className="dcBody">
        {issue ? (
          <>
            <p role="alert">{ui(issue)}</p>
            <button className="dcMain" onClick={connect}>
              <RotateCcw size={17} /> {ui("Try again")}
            </button>
          </>
        ) : stage === "intro" ? (
          <>
            <p>
              {ui(
                "Use your phone’s motion sensor for one short walk. Only you see the result.",
              )}
            </p>
            <button className="dcMain" onClick={connect}>
              <Activity size={19} /> {ui("Allow motion")}
            </button>
          </>
        ) : waiting ? (
          <>
            <p>
              {ui(
                "Allow motion if asked. Keep this page open while we check for readings.",
              )}
            </p>
            <button
              className="dcPlain"
              onClick={() => {
                stop();
                setStage("intro");
              }}
            >
              {ui("Cancel")}
            </button>
          </>
        ) : stage === "ready" ? (
          <>
            <p>
              {ui(
                "Keep the screen on. Carry your phone as usual and count 20 steps at your own pace.",
              )}
            </p>
            <button className="dcMain" onClick={start}>
              <Footprints size={19} /> {ui("Start check")}
            </button>
          </>
        ) : walking ? (
          <>
            <p>
              {ui(
                "Count 20 steps without looking at the screen. Stop walking before you tap Finish check.",
              )}
            </p>
            <button className="dcMain" onClick={finish}>
              <Check size={20} /> {ui("Finish check")}
            </button>
          </>
        ) : stage === "review" ? (
          <>
            <p>{ui("Enter your own count, even if you stopped early.")}</p>
            <div className="dcInput">
              <button
                aria-label={ui("One fewer step")}
                disabled={!input || input <= 1}
                onClick={() => setManual(String(input! - 1))}
              >
                <Minus size={19} />
              </button>
              <input
                aria-label={ui("Your step count")}
                type="text"
                inputMode="numeric"
                maxLength={3}
                autoComplete="off"
                value={manual}
                onChange={(e) => setManual(e.target.value)}
                aria-invalid={!input}
              />
              <button
                aria-label={ui("One more step")}
                disabled={!input || input >= 999}
                onClick={() => setManual(String(input! + 1))}
              >
                <Plus size={19} />
              </button>
            </div>
            {!input && (
              <p role="alert">{ui("Enter a number from 1 to 999.")}</p>
            )}
            <button
              className="dcMain"
              onClick={() => setStage("result")}
              disabled={!input}
            >
              {ui("Compare counts")} <ArrowRight size={18} />
            </button>
          </>
        ) : result && input ? (
          <>
            <div className="dcComparison" aria-live="polite">
              <div>
                <span>{ui("Your count")}</span>
                <strong>{input}</strong>
              </div>
              <i aria-hidden="true">
                <b
                  style={{
                    width: (100 * input) / Math.max(input, measured) + "%",
                  }}
                />
              </i>
              <div>
                <span>{ui("Phone count")}</span>
                <strong>{measured}</strong>
              </div>
              <i aria-hidden="true">
                <b
                  style={{
                    width: (100 * measured) / Math.max(input, measured) + "%",
                  }}
                />
              </i>
              <div className="dcDiff">
                <span>
                  {ui("Difference")}{" "}
                  <b>
                    {result.delta > 0 ? "+" : ""}
                    {result.delta}
                  </b>
                </span>
                <span>
                  {ui("Count error")} <b>{result.error}%</b>
                </span>
              </div>
            </div>
            <p>
              {!measured
                ? ui(
                    "No steps detected. Try a steady rhythm with the phone in a pocket.",
                  )
                : result.delta
                  ? ui(
                      "The difference is relative to your count on this walk only.",
                    )
                  : ui("The counts match on this walk.")}
            </p>
            <button className="dcMain" onClick={connect}>
              <RotateCcw size={17} /> {ui("Try again")}
            </button>
          </>
        ) : null}
        <small>
          <ShieldCheck size={16} aria-hidden="true" />{" "}
          {ui("Nothing saved or added to your daily steps.")}
        </small>
      </div>
      {(stage === "intro" || stage === "result" || issue) && (
        <button
          className="dcPair"
          onClick={() => {
            stop();
            onPair();
          }}
        >
          <UsersRound size={21} />
          <span>
            {ui("Check two phones")}
            <small>{ui("Pair in Together and join live sync on both.")}</small>
          </span>
          <ChevronRight size={18} />
        </button>
      )}
    </dialog>
  );
}
