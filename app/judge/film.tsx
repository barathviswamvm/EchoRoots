"use client";
import { useRef, useState } from "react";
import { ArrowRight, Play } from "lucide-react";
import s from "./judge.module.css";
const chapters = [
  [0, "Two cities", "One family, eleven languages."],
  [10, "Pair privately", "Choose a different goal on each phone."],
  [21, "Leave a note", "Amma pauses at 175 of 350."],
  [32, "Talk as you walk", "Ask the coach to ease off."],
  [43, "Meet halfway", "The other phone reaches 750 of 1,500."],
  [55, "Ask a follow-up", "Hear the answer in the Hindi source."],
  [70, "Plan the week", "Cowork adds two story challenges."],
  [82, "Finish together", "Leave a reply for tomorrow."],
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
          poster="/beside-cover.jpg"
          aria-label="Walk Beside Me in 90 seconds"
          onTimeUpdate={(e) => setAt(e.currentTarget.currentTime)}
          src="/beside.mp4"
        >
          <track
            kind="captions"
            srcLang="en"
            label="English"
            src="/beside.vtt"
            default
          />
        </video>
        <small>
          Two browser sessions · Simulated motion · Fictional voices · Edited
          for time · Live service results recorded
        </small>
      </div>
      <div className={s.chapters}>
        {chapters.map(([time, label, detail], i) => (
          <button
            key={time}
            aria-current={
              at >= time && at < (chapters[i + 1]?.[0] ?? 91)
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
              {Math.floor(time / 60)}:{String(time % 60).padStart(2, "0")}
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
