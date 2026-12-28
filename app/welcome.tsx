"use client";

import { useRef, useLayoutEffect } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  AudioLines,
  ChevronDown,
  Footprints,
  CirclePlay,
  MailOpen,
  HeartHandshake,
  Languages,
} from "lucide-react";
import { welcomeCopy } from "../lib/welcome-copy";
import { guides } from "../lib/guides";
import { storyFor } from "../lib/family-stories";
import { HomeLandscape, place } from "./home-landscape";
import { homeActions } from "../lib/home-options";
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
  const words = welcomeCopy(language);
  const actions = homeActions(language);
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    dialog.focus({ preventScroll: true });
    return () => dialog.close();
  }, []);
  const begin = (to: string) => {
    close();
    // Request iOS motion permission in this tap, before the browser navigates.
    if (
      to === "walk" &&
      !window.dispatchEvent(
        new CustomEvent("amma:start-solo", { cancelable: true }),
      )
    )
      return;
    location.hash = to;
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
            <span>{words.title}</span>
            <em>{words.accent}</em>
          </h1>
          <p className="homeLead">{words.why}</p>
          <div className="homeChoices">
            <button data-start="solo" onClick={() => begin("walk")}>
              <Footprints />
              {actions.start}
              <ArrowRight />
            </button>
            <button data-start="beside" onClick={() => begin("beside")}>
              <HeartHandshake />
              {actions.together}
              <ArrowRight />
            </button>
          </div>
          <Halfway key={language} language={language} copy={copy} />
          <details
            className="homeExplore"
            data-explore=""
            onToggle={(event) => {
              const panel = event.currentTarget;
              if (panel.open)
                requestAnimationFrame(() =>
                  panel.scrollIntoView({ block: "nearest" }),
                );
            }}
          >
            <summary>
              <span>{actions.explore}</span>
              <ChevronDown size={17} />
            </summary>
            <button
              className="homePractice"
              data-start="future"
              onClick={() => begin("future")}
            >
              <MailOpen size={21} />
              {actions.forLater}
              <ArrowRight size={17} />
            </button>
            <button
              className="homePractice"
              data-start="twenty"
              onClick={() => begin("twenty")}
            >
              <CirclePlay size={21} />
              {firstTwentyTitle(language)}
              <ArrowRight size={17} />
            </button>
            <div className="homeIntroLinks">
              <button onClick={() => begin("minute")}>
                {copy("Try a walk in 60 seconds")}
              </button>
              <a href={"/judge?lang=" + language + "#film"}>
                {copy("Watch the film")}
                <ArrowUpRight size={16} />
              </a>
            </div>
          </details>
        </div>
      </div>
    </dialog>
  );
}
