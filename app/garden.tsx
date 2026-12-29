"use client";
import {storyById,storyFor} from "../lib/family-stories";
import { filmCopy } from "./week-film";
import { displayLocale, useCopy, useLanguage } from "./ui";

import { useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Flower2,
  MessageCircle,
  Sprout,
  UsersRound,
  Eye,
  X,
  Headphones,
} from "lucide-react";
import { eligible } from "../lib/evidence.mjs";
import { bloomDays, stageFor, stages } from "../lib/garden.mjs";
import type { Memory } from "../lib/archive";
import type useWalk from "./use-walk";
import { useSharedDays } from "./growth";
import { Blossom, GardenArt } from "./garden-art";
import "./garden.css";

type Props = {
  w: ReturnType<typeof useWalk>;
  stories: Memory[];
  partner?: { steps: number[]; name: string };
  ask: (m: Memory) => void;
};
const label = (key: string, year = false) =>
  new Date(key + "T12:00:00").toLocaleDateString(displayLocale(), {
    day: "numeric",
    month: "short",
    ...(year ? { year: "numeric" } : {}),
  });
const num = (n: number) => n.toLocaleString("en-IN");
function GardenNote({ m, ask }: { m: Memory; ask: Props["ask"] }) {
  const ui = useCopy();

  const audio = useRef<HTMLAudioElement>(null);
  const sample = /^amma[012]$/.test(m.id)||!!storyById(m.id);
  useEffect(() => {
    const a = audio.current;
    if (!a) return;
    const src = sample
      ? storyById(m.id)?.audio || "/" + m.id + ".wav"
      : m.clip && URL.createObjectURL(m.clip);
    if (!src) return;
    a.src = src;
    return () => {
      a.pause();
      a.removeAttribute("src");
      if (!sample) URL.revokeObjectURL(src);
    };
  }, [m.clip, m.id, sample]);
  return (
    <div className="gardenNote">
      <div className="kicker">
        <Headphones />
        {m.speaker} ·{" "}
        {sample
          ? ui("Fictional voice")
          : m.relayStart !== undefined
            ? ui("Family relay")
            : ui("Original voice")}
      </div>
      <h3>{m.title}</h3>
      {sample || m.clip ? (
        <audio
          controls
          preload="metadata"
          ref={audio}
          aria-label={m.title}
          onPlay={(e) =>
            document
              .querySelectorAll<HTMLAudioElement>("audio")
              .forEach((a) => {
                if (a !== e.currentTarget) a.pause();
              })
          }
        />
      ) : (
        <p>{ui("Recording unavailable on this device.")}</p>
      )}
      <details>
        <summary>{ui("Read the memory")}</summary>
        <p lang={m.locale}>{m.transcript}</p>
        <p>{m.translated}</p>
      </details>
      {eligible(m) && (
        <button className="text" onClick={() => ask(m)}>
          <MessageCircle size={18} />
          {ui("Ask about this story")}
          <ChevronRight size={16} />
        </button>
      )}
    </div>
  );
}

export default function Garden({ w, stories, partner, ask }: Props) {
  const {language}=useLanguage();
  const ui = useCopy();

  const { today, days } = w;
  const joint = useSharedDays(days, today, partner?.steps);
  const [preview, show] = useState<number | null>(null);
  const [picked, choose] = useState("");
  const [page, go] = useState(0);
  if (!today) return null;
  const all = bloomDays(days, stories, today);
  const count = all.filter((d) => d.earned).length;
  const stage = stageFor(count);
  const next = stages[stage + 1];
  const size = 6;
  const offset =
    Math.min(page, Math.max(0, Math.ceil(all.length / size) - 1)) * size;
  const visible = all.slice(offset, offset + size);
  const selected = visible.find((d) => d.key === picked) ?? visible[0];
  const notes: Memory[] = selected
    ? selected.ids.flatMap((id: string) => stories.filter((m) => m.id === id))
    : [];
  const shared = selected && joint.includes(selected.key);
  const current = preview ?? stage;
  const walked = days[today]?.steps || 0;
  return (
    <section className="familyGarden" aria-labelledby="gardenTitle">
      <div className="gardenHead">
        <div>
          <span className="kicker">
            <Flower2 /> {ui("Garden")}
          </span>
          <h1 id="gardenTitle">{ui("Our little courtyard")}</h1>
          <p>
            {ui(
              "Walk 500 steps in a day to grow a flower. Nothing wilts on a day off.",
            )}
          </p>
          <button className="gardenPill" onClick={()=>{location.hash="family-week"}} style={{marginTop:12,minHeight:44,whiteSpace:"normal"}}>
            <UsersRound size={18} aria-hidden /> {filmCopy(language)[0]} →
          </button>
        </div>
        <div className="gardenTally">
          <span>
            <b>{num(count)}</b>
            {ui("walk days")}
          </span>
          <span>
            <b>{num(joint.length)}</b>
            {ui("together")}
          </span>
        </div>
      </div>
      <div className="gardenRows">
        <div className="gardenPicture">
          <div
            className="gardenFrame"
            role="img"
            aria-label={
              (preview !== null ? ui("Preview · ") : "") +
              stages[current].name +
              ui(" in a south Indian courtyard beside a river at sunrise")
            }
          >
            <GardenArt stage={current} key={current} />
            <div className="gardenTag">
              {preview === null ? <Sprout size={16} /> : <Eye size={16} />}
              {preview === null
                ? ui("Your garden")
                : ui("Preview · ") + num(stages[current].at) + ui(" days")}
            </div>
          </div>
          <div className="gardenAfter">
            <div className="gardenRow">
              <h2 aria-live="polite">{stages[current].name}</h2>
              {preview === null ? (
                <button
                  className="gardenPill"
                  onClick={() => show(stages.length - 1)}
                >
                  <Eye size={16} /> {ui("Preview growth")}
                </button>
              ) : (
                <button className="gardenPill" onClick={() => show(null)}>
                  <X size={16} /> {ui("End preview")}
                </button>
              )}
            </div>
            <p>
              {preview !== null
                ? ui("Explore each stage. Your walks stay unchanged.")
                : next
                  ? num(next.at - count) +
                    ui(" more walk ") +
                    (next.at - count === 1 ? ui("day") : ui("days")) +
                    ui(" until the ") +
                    next.name.toLowerCase() +
                    "."
                  : ui(
                      "A hundred mornings and more. Your heritage tree is here to stay.",
                    )}
            </p>
            <div
              className="gardenStages"
              role="group"
              aria-label={ui("Preview growth by number of walk days")}
            >
              {stages.map(({ at, name }, i) => (
                <button
                  key={at}
                  data-earned={stage >= i}
                  aria-label={ui("Preview ") + name + " at " + at + ui(" days")}
                  aria-pressed={current === i}
                  onClick={() => show(i === stage ? null : i)}
                >
                  <i />
                  {at}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="gardenAlbum">
          <div className="gardenRow">
            <span className="kicker">
              <Flower2 /> {ui("Flowers & voices")}
            </span>
            {all.length > size && (
              <div className="gardenPages">
                <button
                  disabled={!offset}
                  aria-label={ui("Newer walks")}
                  onClick={() => go(offset / size - 1)}
                >
                  <ChevronLeft />
                </button>
                <button
                  disabled={offset + size >= all.length}
                  aria-label={ui("Older walks")}
                  onClick={() => go(offset / size + 1)}
                >
                  <ChevronRight />
                </button>
              </div>
            )}
          </div>
          {!selected ? (
            <div className="gardenEmpty">
              <div className="gardenStem" aria-hidden="true">
                <Blossom open={false} />
                <Blossom />
                <Blossom open={false} />
              </div>
              <h2>{ui("Your first flower")}</h2>
              <p>
                {ui(
                  "Every flower remembers a walk. Come back to hear the original stories from that day.",
                )}
              </p>
              <progress
                value={walked}
                max={500}
                aria-label={ui("First flower")}
              />
              <b>
                {num(Math.max(0, 500 - walked))} {ui("steps to go")}
              </b>
              <a href="#walk">
                {ui("Start on Today")} <ChevronRight size={17} />
              </a>
            </div>
          ) : (
            <>
              <h2>{ui("Pick a walk")}</h2>
              <p>
                {ui(
                  "Choose a flower to hear its story. A gold ring marks a shared day.",
                )}
              </p>
              <div
                className="gardenDates"
                role="group"
                aria-label={ui("Saved days")}
              >
                {visible.map((d) => (
                  <button
                    key={d.key}
                    aria-label={
                      label(d.key, true) +
                      (joint.includes(d.key) ? ui(", shared") : "") +
                      (d.earned ? ui(", flower") : ui(", relay"))
                    }
                    aria-pressed={d.key === selected.key}
                    onClick={() => choose(d.key)}
                  >
                    <span data-shared={joint.includes(d.key)}>
                      {d.earned ? <Blossom /> : <Headphones />}
                    </span>
                    {label(d.key)}
                  </button>
                ))}
              </div>
              <div className="gardenEntry" key={selected.key}>
                <b>
                  {label(selected.key, true)} · {num(selected.steps)}{" "}
                  {ui("steps")}
                </b>
                {shared && (
                  <small>
                    <UsersRound size={15} /> {ui("Walked together")}
                  </small>
                )}
                {notes.length ? (
                  notes.map((m) => <GardenNote key={m.id} m={m} ask={ask} />)
                ) : (
                  <p>
                    {ui(
                      "This recording has been removed. Your flower is still here.",
                    )}
                  </p>
                )}
              </div>
            </>
          )}
        </div>
      </div>
      <p className="gardenFoot">
        {ui(
          "Only walks recorded on this browser grow the garden. Shared days appear when both phones sync 500 steps for the same date. Clearing site data removes your garden.",
        )}
      </p>
    </section>
  );
}
