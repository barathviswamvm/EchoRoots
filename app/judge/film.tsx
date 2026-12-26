"use client";
import { useRef, useState } from "react";
import { ArrowRight, Play } from "lucide-react";
import s from "./judge.module.css";
const chapters = [
  [0, "Walk apart", "Set a goal from last week’s activity."],
  [15, "Hear the coach", "Tamil warm-up and Hindi milestone cues."],
  [23, "Meet at 500", "Each person walks their half."],
  [31, "Find the answer", "Two Hindi questions, one recording."],
  [46, "Bring it back tomorrow", "Two stories become a Cowork challenge."],
] as const;
export default function Film() {
  const ref = useRef<HTMLVideoElement>(null);
  const [at, setAt] = useState(0);
  return (
    <div className={s.grid}>
      <div>
        <video
          controls
          playsInline
          preload="metadata"
          ref={ref}
          poster="/judge-cover.jpg"
          aria-label="One-minute film"
          onTimeUpdate={(e) => setAt(e.currentTarget.currentTime)}
          src="/judge.mp4"
        >
          <track
            kind="captions"
            srcLang="en"
            label="English"
            src="/judge.vtt"
            default
          />
        </video>
        <small>
          Simulated steps · Fictional voices · Prepared search examples ·
          Recorded Cowork result
        </small>
      </div>
      <div className={s.chapters}>
        {chapters.map(([time, label, detail], i) => (
          <button
            key={time}
            aria-current={
              at >= time && at < (chapters[i + 1]?.[0] ?? 61)
                ? "step"
                : undefined
            }
            onClick={() => {
              const el = ref.current!;
              el.currentTime = time;
              void el.play().catch(() => {});
            }}
          >
            <span>
              <Play size={13} />
              0:{String(time).padStart(2, "0")}
            </span>
            <span>
              <b>{label}</b>
              <small>{detail}</small>
            </span>
          </button>
        ))}
        <a href="/#minute">
          Try the interactive walk <ArrowRight size={17} />
        </a>
      </div>
    </div>
  );
}
