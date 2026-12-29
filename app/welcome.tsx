"use client";

import { useRef, useLayoutEffect, useState } from "react";
import {
  ChartNoAxesColumn,
  ArrowRight,
  SlidersHorizontal,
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
import { useFamilyName } from "./family-name";
import { FirstChoice, choiceWords } from "./first-choice";
import { preference, preferenceKey } from "../lib/first-choice.mjs";
import { HomeLandscape, place } from "./home-landscape";
import { homeActions } from "../lib/home-options";
import { Halfway } from "./first-walk";
import "./welcome.css";
import "./meet-halfway.css";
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
  const { brand } = useFamilyName();
  const [custom, customize] = useState(
    () => typeof location !== "undefined" && location.hash === "#personal",
  );
  const [route, setRoute] = useState(() => {
    try {
      return preference(localStorage.getItem(preferenceKey));
    } catch {
      return "walk";
    }
  });
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    dialog.focus({ preventScroll: true });
    return () => dialog.close();
  }, []);
  useLayoutEffect(() => {
    const d = ref.current;
    if (d) {
      d.scrollTop = 0;
      d.focus({ preventScroll: true });
    }
  }, [custom]);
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
      data-personal={custom}
      onCancel={close}
      aria-labelledby="welcome-heading"
      lang={language}
    >
      <div className="homeIntro">
        <div className="homeIntroArt">
          <HomeLandscape language={language} />
          <div className="homeIntroHeader">
            <strong translate="no">
              <Footprints size={24} />
              {brand}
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
          {custom ? (
            <div className="homePostmark">{copy(place(language))}</div>
          ) : (
            <button
              className="homePostmark parentQuick"
              data-start="amma"
              onClick={() => begin("amma")}
            >
              <AudioLines size={18} />
              {copy("Amma mode")}
              <ArrowRight size={16} />
            </button>
          )}
        </div>
        <div className="homeIntroCopy">
          {custom ? (
            <FirstChoice
              key={language}
              language={language}
              route={route}
              changeRoute={setRoute}
              back={() => customize(false)}
              start={begin}
              pending={pending}
            />
          ) : (
            <>
              <h1 id="welcome-heading">
                <span>{words.title}</span>
                <em>{words.accent}</em>
              </h1>
              <p className="homeLead">{words.why}</p>
              <Halfway key={language} language={language} copy={copy} />
              <div className="homeChoices">
                {(route === "beside"
                  ? ["beside", "walk"]
                  : ["walk", "beside"]
                ).map((to) => (
                  <button
                    key={to}
                    data-start={to === "walk" ? "solo" : "beside"}
                    onClick={() => begin(to)}
                  >
                    {to === "walk" ? <Footprints /> : <HeartHandshake />}
                    {to === "walk" ? actions.start : actions.together}
                    <ArrowRight />
                  </button>
                ))}
              </div>
              <div className="homeOptional">
                <button
                  type="button"
                  className="homeTune"
                  data-start="personal"
                  onClick={() => customize(true)}
                >
                  <SlidersHorizontal size={16} />
                  {choiceWords(language)[0]} <small>15s</small>
                </button>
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
                    data-start="progress"
                    onClick={() => begin("insights")}
                  >
                    <ChartNoAxesColumn />
                    {copy("Insights")}
                    <ArrowRight />
                  </button>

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
                    <a href={"/judge?lang=" + language + "#minute"}>
                      {copy("Try a walk in 60 seconds")}
                      <ArrowUpRight size={16} />
                    </a>
                    <a href={"/judge?lang=" + language + "#film"}>
                      {copy("Watch the film")}
                      <ArrowUpRight size={16} />
                    </a>
                  </div>
                </details>
              </div>
            </>
          )}
        </div>
      </div>
    </dialog>
  );
}
