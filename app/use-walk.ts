"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { advance, dayKey, pedometer, interval, goal } from "../lib/walk.mjs";
type Day = { steps: number; unlocked: string[] };
export type Days = Record<string, Day>;
const fresh = (): Day => ({ steps: 0, unlocked: [] });
const storage = "amma:steps:v1";
type Motion = typeof DeviceMotionEvent & {
  requestPermission?: () => Promise<string>;
};
export default function useWalk(ids: string[]) {
  const [days, setDays] = useState<Days>({}),
    [today, setToday] = useState(""),
    [demo, setDemo] = useState<Day | null>(null);
  const [active, setActive] = useState(false),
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
      let seen = performance.now();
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
        const next = advance(old, delta, pool.current);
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
      window.addEventListener("devicemotion", sensor);
      const watch = setInterval(() => {
        if (performance.now() - seen > 5200) {
          pause();
          setNotice(unavailable);
        }
      }, 1000);
      let lock: WakeLockSentinel | undefined;
      cancel.current = () => {
        clearInterval(watch);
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
        setNotice(e instanceof Error ? e.message : unavailable);
    } finally {
      if (token === version.current) setLoading(false);
    }
  }
  function toggleDemo() {
    pause();
    setNotice("");
    setDemo((d) => (d ? null : advance(fresh(), interval, [])));
  }
  const day = demo || days[today] || fresh();
  return {
    days,
    today,
    day,
    active,
    pause,
    start,
    notice,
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
