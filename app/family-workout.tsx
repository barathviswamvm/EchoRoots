"use client";
import { useEffect, useRef, useState } from "react";
import { AudioLines, HeartHandshake, Play, LockKeyhole } from "lucide-react";
import type { Family } from "./family";
import { Cheers } from "./together";
import { useBeside } from "./beside";
import { useLanguage } from "./ui";
import { storyFor } from "../lib/family-stories";
import { lanes, workoutWords } from "../lib/family-workout.mjs";
import "./family-workout.css";

export function useWorkoutWords() {
  const { language } = useLanguage();
  return workoutWords[language as keyof typeof workoutWords] || workoutWords.en;
}

type Props = {
  family: Family;
  today: string;
  preview: boolean;
  previewGoal: number | null;
  minutes: number;
  steps: number;
  running: boolean;
  playing: boolean;
  onPlaying: (playing: boolean) => void;
  onDraft: (recording: boolean) => void;
};

export default function FamilyWorkout({
  family,
  today,
  preview,
  previewGoal,
  minutes,
  steps,
  running,
  playing,
  onPlaying,
  onDraft,
}: Props) {
  const { language, copy: ui } = useLanguage();
  const sample = storyFor(language);
  const text = useBeside(),
    words = useWorkoutWords();
  const pair = lanes({
    preview,
    previewGoal,
    minutes,
    steps,
    daily: family.daily,
    target: family.goal,
    partner: family.partner,
    sample: sample?.mom,
  });
  const sync = useRef(family.sync);
  sync.current = family.sync;
  const audio = useRef<HTMLAudioElement>(null);
  const [autoplay, auto] = useState(false);
  const heard = useRef(false);
  const ready = !!pair && pair.me.percent >= 50;
  useEffect(() => {
    if (preview || !running || !family.partner) return;
    const refresh = () => {
      if (!document.hidden) void sync.current(true);
    };
    refresh();
    const timer = setInterval(refresh, 5000);
    return () => clearInterval(timer);
  }, [preview, running, family.partner?.id]);
  useEffect(() => {
    const player = audio.current;
    return () => {
      player?.pause();
      onPlaying(false);
      onDraft(false);
    };
  }, [onPlaying, onDraft]);
  const play = () => {
    if (!audio.current || document.hidden) return;
    heard.current = true;
    audio.current.currentTime = 0;
    void audio.current.play().catch(() => {
      auto(false);
      onPlaying(false);
    });
  };
  useEffect(() => {
    if (!preview) return;
    if (!running) audio.current?.pause();
    if (ready && running && autoplay && !heard.current) play();
  }, [ready, running, preview, autoplay]);
  if (!pair) return null;
  const num = (n: number) => n.toLocaleString(language + "-IN");
  return (
    <section className="fwDuet" aria-label={words[0]}>
      <header>
        <HeartHandshake size={17} />
        {preview ? words[2] : words[4]}
        {playing && (
          <span role="status">
            <AudioLines size={16} />
            {words[3]}
          </span>
        )}
      </header>
      <div className="fwGoals">
        {[pair.me, pair.other].map((lane, i) => (
          <div key={i}>
            <div>
              <strong dir="auto">{i ? pair.name : ui("You")}</strong>
              <b>{num(lane.percent)}%</b>
            </div>
            <div
              className="fwLane"
              role="progressbar"
              aria-valuenow={lane.percent}
              aria-label={i ? pair.name : ui("You")}
            >
              <i style={{ width: lane.percent + "%" }} />
            </div>
            <span>
              {num(lane.count)} / {num(lane.goal)} {ui("steps")}
            </span>
          </div>
        ))}
      </div>
      {preview && sample ? (
        <div className="fwSample">
          {ready ? (
            <button onClick={play}>
              <Play size={16} />
              {text.unlocked} · {sample.mom}
            </button>
          ) : (
            <label>
              <LockKeyhole size={16} />
              {words[5]}
              <input
                type="checkbox"
                checked={autoplay}
                onChange={(e) => auto(e.target.checked)}
              />
            </label>
          )}
          <audio
            ref={audio}
            hidden={!ready}
            controls
            preload="none"
            src={sample.audio}
            onPlay={() => onPlaying(true)}
            onPause={() => onPlaying(false)}
            onEnded={() => onPlaying(false)}
            onError={() => onPlaying(false)}
          />
        </div>
      ) : (
        family.session &&
        family.partner && (
          <>
            <Cheers
              key={family.session.room}
              session={family.session}
              name={family.partner.name}
              workout={{ onPlaying, onDraft }}
              beside={{
                target: family.goal,
                daily: family.daily,
                today,
                active: running,
                otherGoal: family.partner.goal || 500,
              }}
            />
            {family.error && <small role="alert">{ui(family.error)}</small>}
          </>
        )
      )}
    </section>
  );
}
