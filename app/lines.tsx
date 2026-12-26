"use client";
import { useCopy } from "./ui";

import { useState, useEffect, useRef } from "react";
import { Play, AudioLines } from "lucide-react";
import chapters from "../lib/amma.json";
import { captions } from "../lib/captions.mjs";
const splits = [10, 5, 5];
export default function Lines({
  player,
  id,
}: {
  player: React.RefObject<HTMLAudioElement | null>;
  id: string;
}) {
  const ui = useCopy();

  const index = Number(id.slice(-1));
  const words = chapters[index].words;
  const [active, set] = useState(-1);
  const ending = useRef(0);
  useEffect(() => {
    const a = player.current;
    if (!a) return;
    let frame = 0;
    function reset() {
      ending.current = 0;
      set(-1);
      cancelAnimationFrame(frame);
    }
    function tick() {
      if (!a || a.paused) return;
      if (ending.current && a.currentTime >= ending.current) {
        a.pause();
        reset();
        return;
      }
      set(a.currentTime >= words[splits[index]].start - 0.1 ? 1 : 0);
      frame = requestAnimationFrame(tick);
    }
    function start() {
      cancelAnimationFrame(frame);
      tick();
    }
    function cancel() {
      ending.current = 0;
    }
    a.addEventListener("playing", start);
    a.addEventListener("pause", reset);
    a.addEventListener("emptied", reset);
    a.addEventListener("seeking", cancel);
    if (!a.paused) start();
    return () => {
      cancelAnimationFrame(frame);
      a.removeEventListener("playing", start);
      a.removeEventListener("pause", reset);
      a.removeEventListener("emptied", reset);
      a.removeEventListener("seeking", cancel);
    };
  }, [player, index, words]);
  return (
    <div className="lines">
      <small>
        {ui("Tap a sentence to replay it in the selected language")}
      </small>
      {[
        [0, splits[index] - 1],
        [splits[index], words.length - 1],
      ].map(([first, last], i) => {
        const key = (id + ":" + first + ":" + last) as keyof typeof captions;
        return (
          <button
            key={i}
            aria-pressed={active === i}
            onClick={() => {
              const a = player.current;
              if (!a) return;
              const until = i === 0 ? words[splits[index]].start - 0.15 : 0;
              a.currentTime = i === 0 ? 0 : words[first].start - 0.1;
              a.addEventListener(
                "seeked",
                () => {
                  ending.current = until;
                },
                { once: true },
              );
              void a.play().catch(() => {});
            }}
          >
            {active === i ? (
              <AudioLines size={14} />
            ) : (
              <Play size={14} fill="currentColor" />
            )}
            <span>
              <span lang="ta">
                {words
                  .slice(first, last + 1)
                  .map((w) => w.text)
                  .join(" ")}
              </span>
              <span lang="en">{ui(captions[key])}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
