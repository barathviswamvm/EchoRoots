"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { advance, dayKey, pedometer, interval, goal } from "../lib/walk.mjs";
import { mergeSteps } from "../lib/step-file.mjs";
import { observeMotion, noteStarted } from "../lib/walking-impact.mjs";
import { readPlan, planKey } from "../lib/fitness.mjs";
import { logRoutine } from "../lib/routine.mjs";
import { recordMotion } from "../lib/fitness.mjs";
type Day = {
  steps: number;
  unlocked: string[];
  movingMs?: number;
  intervals?: number;
  walkMark?: { target: number; playedAt: number | null } | null;
};
export type Days = Record<string, Day>;
const fresh = (): Day => ({ steps: 0, unlocked: [] });
const storage = "amma:steps:v1";
type Motion = typeof DeviceMotionEvent & {
  requestPermission?: () => Promise<string>;
};
export default function useWalk(ids: string[], demoIds: string[] = []) {
  const [days, setDays] = useState<Days>({}),
    [today, setToday] = useState(""),
    [demo, setDemo] = useState<Day | null>(null);
  const [active, setActive] = useState(false),
    [autoPaused, still] = useState(false),
    [loading, setLoading] = useState(false),
    [notice, setNotice] = useState(""),
    [storageError, setStorageError] = useState(false);
  const pool = useRef(ids),
    data = useRef<Days>({}),
    cancel = useRef(() => {}),
    version = useRef(0);
  useEffect(() => {
    pool.current = ids;
  }, [ids]);
  const pause = useCallback(() => {
    version.current++;
    cancel.current();
    cancel.current = () => {};
    setActive(false);
    still(false);
    setLoading(false);
  }, []);
  useEffect(() => {
    const sync = () => {
      try {
        const raw = JSON.parse(localStorage.getItem(storage) || "{}");
        if (
          !raw ||
          typeof raw !== "object" ||
          Object.values(raw as Days).some(
            (d) =>
              !Number.isSafeInteger(d.steps) ||
              d.steps < 0 ||
              !Array.isArray(d.unlocked) ||
              d.unlocked.length !== Math.floor(d.steps / interval),
          )
        )
          throw Error();
        data.current = raw;
        setDays(raw);
      } catch {
        setStorageError(true);
      }
      setToday(dayKey());
    };
    sync();
    const change = (e: StorageEvent) => {
      if (e.key === storage) {
        pause();
        sync();
        setNotice(
          "Progress updated in another tab. Resume here to keep walking.",
        );
      }
    };
    const hide = () => {
      if (document.hidden) pause();
      else setToday(dayKey());
    };
    const tick = setInterval(() => setToday(dayKey()), 15000);
    window.addEventListener("storage", change);
    document.addEventListener("visibilitychange", hide);
    return () => {
      cancel.current();
      version.current++;
      clearInterval(tick);
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("storage", change);
    };
  }, [pause]);
  async function start() {
    pause();
    const token = version.current;
    setNotice("");
    setLoading(true);
    const unavailable =
      "No motion readings. Use a phone with motion access enabled, or try the demo.";
    try {
      const event = window.DeviceMotionEvent as Motion;
      if (!event || !window.isSecureContext) throw Error(unavailable);
      if (
        event.requestPermission &&
        (await event.requestPermission()) !== "granted"
      )
        throw Error(
          "Motion access is off. Enable it in browser settings or try the demo.",
        );
      if (token !== version.current || document.hidden) return;
      const peak = pedometer();
      let seen = performance.now(),
        moved = seen,
        prior: number | undefined,
        lastDay = "";
      const sensor = (e: DeviceMotionEvent) => {
        if (document.hidden || token !== version.current) return;
        const a = e.accelerationIncludingGravity;
        if (
          !a ||
          ![a.x, a.y, a.z].every(Number.isFinite) ||
          Math.hypot(a.x!, a.y!, a.z!) < 2
        )
          return;
        seen = performance.now();
        const delta = peak(e.timeStamp, a.x, a.y, a.z);
        if (!delta) return;
        const key = dayKey(),
          old = data.current[key] || fresh();
        moved = seen;
        still(false);
        let plan;
        try {
          plan = readPlan(localStorage.getItem(planKey));
        } catch {}
        const next = {
          walkMark: plan
            ? observeMotion(old, plan.goal, plan.rest === key)
            : null,
          ...advance(old, delta, pool.current),
          ...recordMotion(
            old,
            e.timeStamp,
            key === lastDay ? prior : undefined,
            delta,
          ),
        };
        if (next.walkMark && key !== lastDay)
          logRoutine({ hour: new Date().getHours() }, key);
        prior = e.timeStamp;
        lastDay = key;
        const saved = { ...data.current, [key]: next };
        data.current = saved;
        setDays(saved);
        setToday(key);
        try {
          localStorage.setItem(storage, JSON.stringify(saved));
        } catch {
          setStorageError(true);
        }
        if (next.unlocked.length !== old.unlocked.length)
          navigator.vibrate?.([80, 60, 80]);
      };
      const heard = () => {
        if (document.hidden || token !== version.current) return;
        const key = dayKey(),
          old = data.current[key];
        const next = noteStarted(old);
        if (!next || old === next) return;
        const saved = { ...data.current, [key]: next };
        data.current = saved;
        setDays(saved);
        try {
          localStorage.setItem(storage, JSON.stringify(saved));
        } catch {
          setStorageError(true);
        }
      };
      window.addEventListener("beside:heard", heard);
      window.addEventListener("devicemotion", sensor);
      const watch = setInterval(() => {
        if (performance.now() - seen > 5200) {
          pause();
          setNotice(unavailable);
        } else if (performance.now() - moved > 5000) {
          // Keep the foreground sensor subscribed to catch the next real pace.
          still(true);
        }
      }, 1000);
      let lock: WakeLockSentinel | undefined;
      cancel.current = () => {
        clearInterval(watch);
        window.removeEventListener("beside:heard", heard);
        window.removeEventListener("devicemotion", sensor);
        void lock?.release().catch(() => {});
      };
      setActive(true);
      void navigator.wakeLock
        ?.request("screen")
        .then((l) => {
          if (token !== version.current) void l.release();
          else lock = l;
        })
        .catch(() => {});
    } catch (e) {
      if (token === version.current)
        setNotice(
          e instanceof Error &&
            (e.name === "NotAllowedError" ||
              e.message.startsWith("Motion access"))
            ? "Motion access is off. Enable it in browser settings or try the demo."
            : unavailable,
        );
    } finally {
      if (token === version.current) setLoading(false);
    }
  }
  function toggleDemo() {
    pause();
    setNotice("");
    setDemo((d) => (d ? null : advance(fresh(), interval, [])));
  }
  // Demo steps follow the current language. Earned IDs always stay on their original day.
  const day = demo
    ? advance(fresh(), demo.steps, demoIds)
    : days[today] || fresh();
  return {
    days,
    today,
    day,
    active,
    importDay: (raw: string) => {
      if (demo) throw Error();
      pause();
      const date = dayKey();
      const prior = data.current[date] || fresh();
      const saved = {
        ...data.current,
        [date]: {
          ...mergeSteps(prior, raw, date, pool.current),
          walkMark: null,
        },
      };
      localStorage.setItem(storage, JSON.stringify(saved));
      window.dispatchEvent(new Event("amma:step-import"));
      data.current = saved;
      setDays(saved);
      setToday(date);
    },
    autoPaused,
    pause,
    start,
    notice,
    motionIssue: notice.startsWith("Motion access")
      ? ("denied" as const)
      : notice.startsWith("No motion readings")
        ? ("signal" as const)
        : null,
    dismissNotice: () => setNotice(""),
    loading,
    storageError,
    demo: !!demo,
    toggleDemo,
    total: Object.values(days).reduce((sum, d) => sum + d.steps, 0),
    simulate: () =>
      setDemo((d) =>
        !d || d.steps >= goal
          ? advance(fresh(), interval, [])
          : advance(d, interval, []),
      ),
  };
}
