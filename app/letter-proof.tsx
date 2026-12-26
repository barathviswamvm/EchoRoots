"use client";
import { useCopy } from "./ui";

import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  ChevronDown,
  Download,
  ExternalLink,
  Footprints,
  LockKeyhole,
  MailOpen,
  Mic,
  Sprout,
} from "lucide-react";
import sample from "../lib/sample-week.json";
import response from "../lib/sample-letter.json";
import { inspectSample } from "../lib/letter-proof.mjs";
import "./letter-proof.css";

// Never take the user's current week as a prop. This entire view is a replay
// of a fixed, public example, isolated from saved letters and step tracking.
const run = inspectSample(sample, response);
const stages = [
  ["Week", CalendarDays],
  ["Cowork", MailOpen],
  ["Walk", Footprints],
] as const;
const next = ["See the reply", "Try the walk", "Back to letter"];

export default function LetterProof({
  back,
  repeat,
  download,
}: {
  back: () => void;
  repeat: () => void;
  download: (content: string, name: string, type: string) => void;
}) {
  const ui = useCopy();

  const [stage, show] = useState(0);
  const [finished, finish] = useState(false);
  const [copied, copy] = useState<"" | "success" | "manual">("");
  const [exported, sent] = useState(false);

  return (
    <section className="lp" aria-label={ui("Cowork example")}>
      <button className="lpBack" onClick={back}>
        <ArrowLeft size={16} aria-hidden="true" /> {ui("Back to letter")}
      </button>
      <h2>{ui("From jasmine to 500 steps")}</h2>
      <p className="lpIntro">
        {ui(
          "A fictional week and a saved Sarvam Cowork reply. Exploring this example sends nothing.",
        )}
      </p>
      <div
        className="lpRail"
        role="group"
        aria-label={ui("Follow the example")}
      >
        {stages.map(([title, Icon], index) => (
          <button
            key={title}
            aria-pressed={stage === index}
            onClick={() => show(index)}
          >
            <Icon size={21} aria-hidden="true" />
            <span>{ui(title)}</span>
          </button>
        ))}
      </div>
      <div className="lpCard" key={stage}>
        <h3 aria-live="polite">
          {stage === 0
            ? ui("Two memories by the river")
            : stage === 1
              ? ui("A letter and a question")
              : ui("The last step unlocks a question")}
        </h3>
        {stage === 0 ? (
          <>
            <p className="lpMeta">
              <Sprout size={16} aria-hidden="true" />{" "}
              {ui("20 Dec 2026 · 3,400 steps · 5 flowers")}
            </p>
            <div className="lpQuotes" translate="no" lang="en">
              {sample.excerpts.map((excerpt) => (
                <blockquote key={excerpt}>{excerpt}</blockquote>
              ))}
            </div>
            <details>
              <summary>
                {ui("Exact Cowork request")}{" "}
                <ChevronDown size={16} aria-hidden="true" />
              </summary>
              <pre tabIndex={0} translate="no" lang="en">
                {run.request}
              </pre>
            </details>
          </>
        ) : stage === 1 ? (
          <>
            <p>
              {ui(
                "We pasted the request into Cowork using the Sunday Letter skill. We brought its reply back by hand.",
              )}
            </p>
            <div className="lpLinks">
              <a href={run.skillSource} target="_blank" rel="noreferrer">
                {ui("Read the skill")}{" "}
                <ExternalLink size={14} aria-hidden="true" />
              </a>
              <a href="/amma-sunday-letter.zip" download>
                <Download size={15} aria-hidden="true" /> {ui("Skill ZIP")}
              </a>
            </div>
            <blockquote translate="no" lang="en">
              {run.reply.letter}
            </blockquote>
            <details>
              <summary>
                {ui("Original reply (JSON)")}{" "}
                <ChevronDown size={16} aria-hidden="true" />
              </summary>
              <pre tabIndex={0} translate="no" lang="en">
                {JSON.stringify(run.reply, null, 2)}
              </pre>
              <button
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(
                      JSON.stringify(run.reply),
                    );
                    copy("success");
                  } catch {
                    copy("manual");
                  }
                }}
              >
                {ui("Copy sample reply")}
              </button>
              <span role="status" className="lpStatus">
                {copied === "success"
                  ? ui("Copied.")
                  : copied === "manual"
                    ? ui("Select the JSON above and copy it.")
                    : ""}
              </span>
            </details>
            <div className="lpValidated">
              <Check size={16} aria-hidden="true" />
              <span>
                {ui(
                  "The app checked the date and reply format. The original week supplies the totals.",
                )}
              </span>
            </div>
          </>
        ) : (
          <>
            <p>
              {ui(
                "The letter gives you something to notice. After 500 new steps, you can record a reply.",
              )}
            </p>
            <div className="lpChallenge">
              <div role="group" aria-label={ui("Preview step count")}>
                <button aria-pressed={!finished} onClick={() => finish(false)}>
                  <LockKeyhole size={15} aria-hidden="true" /> {ui("499 steps")}
                </button>
                <button aria-pressed={finished} onClick={() => finish(true)}>
                  <Mic size={15} aria-hidden="true" /> {ui("500 steps")}
                </button>
              </div>
              <div aria-live="polite">
                <b>{finished ? ui("Ready to answer") : ui("One more step")}</b>
                <blockquote translate="no" lang="en">
                  {finished
                    ? run.challenge.reflection
                    : run.challenge.whileWalking}
                </blockquote>
              </div>
            </div>
            <p className="lpNote">
              {ui(
                "Preview only. No steps are saved. Pin the letter to Today to try it on your next walk.",
              )}
            </p>
          </>
        )}
        <button
          className="ink lpNext"
          onClick={() => (stage === 2 ? back() : show(stage + 1))}
        >
          {ui(next[stage])} <ArrowRight size={16} aria-hidden="true" />
        </button>
      </div>
      <div className="lpTools">
        <button
          onClick={() => {
            download(
              JSON.stringify(run, null, 2),
              "sunday-letter-example.json",
              "application/json",
            );
            sent(true);
          }}
        >
          <Download size={16} aria-hidden="true" />{" "}
          {ui("Download example (JSON)")}
        </button>
        <button onClick={repeat}>
          {ui("Try the sample in Cowork")}{" "}
          <ArrowRight size={15} aria-hidden="true" />
        </button>
      </div>
      <span className="lpStatus" role="status">
        {exported &&
          ui(
            "Download requested. Includes the sample request, reply, challenge and instructions.",
          )}
      </span>
    </section>
  );
}
