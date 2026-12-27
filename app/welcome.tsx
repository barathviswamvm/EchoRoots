"use client";

import { useRef, useLayoutEffect } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  AudioLines,
  ChevronDown,
  Footprints,
  HeartHandshake,
  Languages,
} from "lucide-react";
import { guides } from "../lib/guides";
import { storyFor } from "../lib/family-stories";
import { HomeLandscape, place } from "./home-landscape";
import { Halfway } from "./first-walk";
import "./welcome.css";
import { firstTwentyTitle } from "./first-twenty";

export function Welcome({
  language,
  copy,
  change,
  close,
  pending,
}: {
  language: string;
  copy: (s: string) => string;
  change: (code: string) => void;
  close: () => void;
  pending: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    dialog.focus({ preventScroll: true });
    return () => dialog.close();
  }, []);
  const begin = (to: string) => {
    close();
    if (to) location.hash = to;
  };
  return (
    <dialog
      ref={ref}
      className="homeWelcome"
      onCancel={close}
      aria-labelledby="welcome-heading"
      lang={language}
    >
      <div className="homeIntro">
        <div className="homeIntroArt">
          <HomeLandscape language={language} />
          <div className="homeIntroHeader">
            <strong translate="no">
              <AudioLines size={24} />
              {storyFor(language)?.brand || "Walk with Amma"}
            </strong>
            <label aria-busy={pending}>
              <Languages size={17} />
              <span>{guides[language].native}</span>
              <ChevronDown size={15} />
              <select
                aria-label={copy("Change app language")}
                value={language}
                onChange={(e) => change(e.target.value)}
              >
                {Object.entries(guides).map(([code, g]) => (
                  <option key={code} value={code} lang={code}>
                    {g.native}
                    {code !== "en" ? " · " + g.name : ""}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="homePostmark">{copy(place(language))}</div>
        </div>
        <div className="homeIntroCopy">
          <h1 id="welcome-heading">
            <span>{copy("Amma walks at sunrise.")}</span>
            <span>{copy("I walk at dusk.")}</span>
            <em>{copy("We still walk together.")}</em>
          </h1>
          <Halfway key={language} language={language} copy={copy} />
          <div className="homeChoices">
            <button data-start="twenty" onClick={() => begin("twenty")}>
              <Footprints />
              {firstTwentyTitle(language)}
              <ArrowRight />
            </button>
            <button data-start="beside" onClick={() => begin("beside")}>
              <HeartHandshake />
              {copy("Walk with my family")}
              <ArrowRight />
            </button>
            <button data-start="solo" onClick={() => begin("walk")}>
              <Footprints />
              {copy("Walk on my own")}
              <ArrowRight />
            </button>
          </div>
          <div className="homeIntroLinks">
            <button onClick={() => begin("minute")}>
              {copy("Try a walk in 60 seconds")}
            </button>
            <a href="/judge">
              {copy("Watch the film")}
              <ArrowUpRight size={16} />
            </a>
          </div>
        </div>
      </div>
    </dialog>
  );
}
