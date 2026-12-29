"use client";

import { useState, useId } from "react";
import {
  AudioLines,
  Smartphone,
  HeartHandshake,
  Footprints,
  Search,
  CalendarDays,
  ArrowRight,
  CodeXml,
  Cloud,
  ExternalLink,
  CircleCheck,
  FlaskConical,
} from "lucide-react";
import styles from "./map.module.css";

const repo = "https://github.com/barathviswamvm/EchoRoots/blob/walk-with-amma/";
const stages = [
  {
    id: "beside",
    name: "Pair",
    icon: HeartHandshake,
    heading: "Halfway means something different on each phone.",
    from: "Amma’s phone",
    local:
      "At 175 of 350 steps, she stops to leave a five-second message. Her phone encrypts the voice note and its position in the walk.",
    sent: "Private relay",
    network:
      "The relay sees request times and sizes. It receives encrypted notes. Only share the invitation link with your partner because it contains the key.",
    to: "My phone",
    result:
      "My goal is 1,500 steps. My phone opens the message at 750 steps, even if I walk hours later.",
    tools: [
      [
        "Web Crypto",
        "The default path encrypts the clip and position locally. If the sender requests a caption, Saaras processes the clip and Mayura and 105B process the text before local encryption.",
        "lib/beside.mjs",
      ],
      [
        "Private storage",
        "Holds up to four timed notes per sender for up to 48 hours.",
        "lib/group-server.mjs",
      ],
    ],
    check:
      "The unequal-goal test checks the last locked step and the first unlocked step. Try the halfway preview without pairing.",
    test: "beside",
    action: "Try Walk Beside Me",
    url: "/#beside",
  },
  {
    id: "move",
    name: "Walk",
    icon: Footprints,
    heading: "Walk at your own pace with spoken cues.",
    from: "Motion sensor",
    local:
      "The phone filters motion, counts steps and times the warm-up, brisk walk and cool-down. Raw motion readings stay here.",
    sent: "Spoken cues",
    network:
      "The guide requests a fixed cue by ID and language. Optional voice commands send brief speech for transcription. Mira is a separate live conversation.",
    to: "Headphones",
    result:
      "A cue plays in the chosen language. Pausing and adjusting the workout happen on the phone.",
    tools: [
      [
        "Bulbul",
        "Speaks a fixed guide phrase. The server can reuse a cached cue.",
        "app/api/workout/route.ts",
      ],
      [
        "Saaras",
        "Transcribes spoken workout commands when the walker enables the mic.",
        "app/walk-talk.tsx",
      ],
      [
        "Voice Agents",
        "Mira helps rehearse a note after stopping. Sarvam may retain live audio and transcripts.",
        "app/mira.tsx",
      ],
    ],
    check:
      "Choose Preview in 30s to hear each phase. Preview steps never advance a real goal.",
    test: "workout",
    action: "Open guided workout",
    url: "/#workout",
  },
  {
    id: "keep",
    name: "Record",
    icon: AudioLines,
    heading: "Keep her voice alongside the transcript.",
    from: "Local recorder",
    local:
      "Record or upload a story. Review it on this phone and choose between manual captions and automatic processing.",
    sent: "Optional processing",
    network:
      "Transcription, diary cleanup and dubbing each send the selected audio for their own task. A dub requires a separate choice.",
    to: "Story archive",
    result:
      "The original recording stays in the browser archive. Keep an editable diary or a separate listening track alongside it.",
    tools: [
      [
        "Saaras",
        "Returns words and timestamps that a later question can point to.",
        "app/api/transcribe/route.ts",
      ],
      [
        "Dictate",
        "Turns speech into an editable diary entry. Its text stays out of the family relay.",
        "app/api/dictate/route.ts",
      ],
      [
        "Content Studio",
        "Produces a separate dub using a preset voice. The search player still uses the original.",
        "lib/studio.mjs",
      ],
    ],
    check:
      "Compare a dub and its source. The export test verifies that the translated track stays out of the relay.",
    test: "studio",
    action: "Open memories",
    url: "/#journal",
  },
  {
    id: "ask",
    name: "Ask",
    icon: Search,
    heading: "Ask in English. Hear her own words.",
    from: "My question",
    local:
      "Type a question or ask aloud. A spoken question goes to transcription. The original story audio stays on the phone during search.",
    sent: "Passage search",
    network:
      "The service receives the question, selected speaker labels, transcript words and up to four previous answered turns. It returns a checked word range or no match.",
    to: "Source player",
    result:
      "The browser maps the range back to timestamps and plays the original audio. An unverified match plays nothing.",
    tools: [
      [
        "Mayura",
        "Translates a selected passage for comparison across languages.",
        "lib/sarvam.mjs#L540-L560",
      ],
      [
        "Sarvam 105B",
        "Resolves follow-ups and selects a candidate sentence when needed.",
        "lib/sarvam.mjs#L387-L494",
      ],
      [
        "Sarvam Prism",
        "Checks relevance. The app requires a yes score of at least 0.65 before playback.",
        "lib/sarvam.mjs#L499-L536",
      ],
    ],
    check:
      "The Hindi tour plays prepared excerpts at 0.061–2.379 s and 2.740–5.065 s. Live Ask uses the search path above with an unlocked story.",
    test: "ask",
    action: "Try Hindi excerpts",
    url: "/?lang=hi#stories",
  },
  {
    id: "week",
    name: "Plan",
    icon: CalendarDays,
    heading: "A new reason to walk tomorrow.",
    from: "Recent walks",
    local:
      "Completed days and the walkers’ chosen limits shape two personal targets. The phone assigns recovery days and keeps the schedule.",
    sent: "Optional prompts",
    network:
      "The weekly planner sends two fictional story IDs and an active-day count per request. A separate letter activity sends a chosen page or reviewed excerpt.",
    to: "Seven-day plan",
    result:
      "Keep the plan and launch a guided walk from a walking day. The agent contributes prompts. Local rules determine targets.",
    tools: [
      [
        "Cowork",
        "A Managed Agent returns a title, an observation cue and a question for each story pair.",
        "lib/walking-agent.mjs",
      ],
      [
        "Document AI",
        "Reads one page of a letter for the walker to review.",
        "app/api/letter/route.ts",
      ],
      [
        "Token Factory",
        "Turns a chosen excerpt, activity count and language into a walking challenge using Gemma 4.",
        "lib/inspiration.mjs",
      ],
    ],
    check:
      "Preview a week with two different goals. Compare walk days with recovery days, then inspect the scheduling tests.",
    test: "seven-days",
    action: "Open weekly planner",
    url: "/#week",
  },
] as const;

export default function WalkMap() {
  const [selection, select] = useState(0);
  const content = useId();
  const stage = stages[selection];
  const flow = [
    [Smartphone, stage.from, stage.local],
    [Cloud, stage.sent, stage.network],
    [CircleCheck, stage.to, stage.result],
  ] as const;
  return (
    <section
      className={styles.architecture}
      aria-labelledby="architecture"
      id="how-it-works"
    >
      <h2 id="architecture">How a walk works</h2>
      <p>
        Follow a family across five moments. Choose one to see what stays on the
        phone, what travels and where 11 Sarvam products help.
      </p>
      <div className={styles.frame}>
        <div
          role="group"
          className={styles.route}
          aria-label="Choose a moment in the walk"
        >
          {stages.map(({ id, name, icon: Icon }, index) => (
            <button
              key={id}
              aria-controls={content}
              aria-pressed={index === selection}
              onClick={() => select(index)}
            >
              <span>
                <Icon size={22} aria-hidden />
              </span>
              {name}
            </button>
          ))}
        </div>
        <div id={content} className={styles.detail}>
          <h3 aria-live="polite">{stage.heading}</h3>
          <ol className={styles.flow} key={stage.id}>
            {flow.map(([Icon, title, detail], index) => (
              <li key={title}>
                <div className={styles.legend}>
                  <Icon size={17} aria-hidden />
                  {["On device", "Over the network", "On device"][index]}
                </div>
                <strong>{title}</strong>
                <p>{detail}</p>
                {index < 2 && (
                  <ArrowRight className={styles.arrow} size={22} aria-hidden />
                )}
              </li>
            ))}
          </ol>
          <div className={styles.sources}>
            <h4>
              <CodeXml size={19} />
              {selection === 0 ? "Pairing code" : "Sarvam integrations"}
            </h4>
            <div>
              {stage.tools.map(([name, detail, path]) => (
                <div key={name}>
                  <a href={repo + path} target="_blank" rel="noreferrer">
                    {name}
                    <ExternalLink size={14} />
                  </a>
                  <p>{detail}</p>
                </div>
              ))}
            </div>
          </div>
          <div className={styles.verify}>
            <div>
              <a
                href={repo + "tests/" + stage.test + ".test.mjs"}
                target="_blank"
                rel="noreferrer"
              >
                <FlaskConical size={16} />
                View test code
                <ExternalLink size={13} />
              </a>
              <p>{stage.check}</p>
            </div>
            <a href={stage.url} className={styles.try}>
              {stage.action}
              <ArrowRight size={17} />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
