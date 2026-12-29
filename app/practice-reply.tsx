"use client";
import { useEffect, useRef, useState } from "react";
import { Mic, Square } from "lucide-react";
import { parentCopy } from "../lib/parent";
import meet from "../lib/meet-halfway.json";

// A transient, local-only rehearsal. Never enters the family relay or archive.
export default function PracticeReply({
  language,
  label,
  pause,
  lock,
}: {
  lock: (v: boolean) => void;
  language: string;
  label: string;
  pause: () => void;
}) {
  const words =
    parentCopy[language as keyof typeof parentCopy] ?? parentCopy.en;
  const [src, setSrc] = useState("");
  const [mode, setMode] = useState<"idle" | "waiting" | "capturing" | "failed">(
    "idle",
  );
  const recording = useRef<MediaRecorder | null>(null);
  const generation = useRef(0);
  const timer = useRef(0);
  const local = useRef("");
  function stop() {
    clearTimeout(timer.current);
    const r = recording.current;
    if (r?.state === "recording") r.stop();
    r?.stream.getTracks().forEach((t) => t.stop());
    recording.current = null;
  }
  function clear() {
    generation.current++;
    if (recording.current) recording.current.onstop = null;
    stop();
    if (local.current) URL.revokeObjectURL(local.current);
    local.current = "";
  }
  useEffect(() => {
    lock(mode === "waiting" || mode === "capturing");
  }, [mode, lock]);
  useEffect(() => {
    function hide() {
      if (document.hidden) {
        if (!recording.current) generation.current++;
        stop();
        if (!local.current) setMode("idle");
      }
    }
    document.addEventListener("visibilitychange", hide);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      clear();
    };
  }, []);
  async function begin() {
    pause();
    setMode("waiting");
    const token = ++generation.current;
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (token !== generation.current || document.hidden) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      const r = (recording.current = new MediaRecorder(stream));
      const chunks: Blob[] = [];
      r.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      r.onstop = () => {
        if (token !== generation.current) return;
        if (!chunks.length) {
          setMode("failed");
          return;
        }
        local.current = URL.createObjectURL(
          new Blob(chunks, { type: r.mimeType }),
        );
        setSrc(local.current);
        setMode("idle");
      };
      r.start();
      setMode("capturing");
      timer.current = window.setTimeout(stop, 5000);
    } catch {
      stream?.getTracks().forEach((t) => t.stop());
      if (token === generation.current) setMode("failed");
    }
  }
  return (
    <div className="meetReply">
      <small>{(meet[language as keyof typeof meet] ?? meet.en)[1]}</small>
      {src ? (
        <>
          <audio aria-label={label} src={src} controls onPlay={pause} />
          <button
            onClick={() => {
              clear();
              setSrc("");
            }}
          >
            {words.retry}
          </button>
        </>
      ) : (
        <button
          onClick={mode === "capturing" ? stop : begin}
          disabled={mode === "waiting"}
        >
          {mode === "capturing" ? (
            <>
              <Square size={17} />
              {words.stop}
            </>
          ) : (
            <>
              <Mic size={17} />
              {mode === "waiting" ? words.processing : label} · 5s
            </>
          )}
        </button>
      )}
      {mode === "failed" && <small role="alert">{words.failed}</small>}
    </div>
  );
}
