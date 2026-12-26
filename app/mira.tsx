"use client";
import { useCopy } from "./ui";

import Proof, { operations, type ProofItem } from "./proof";
import { useEffect, useRef, useState } from "react";
import { Mic, PhoneOff, AudioLines } from "lucide-react";
import { mira } from "../lib/mira.mjs";
import type { ConversationAgent } from "@sarvam/voice-agents-sdk/browser";

const offline =
  "Mira couldn’t connect. Check microphone access or record directly.";
export default function Mira({ record }: { record: (topic: string) => void }) {
  const ui = useCopy();

  const [status, setStatus] = useState(""),
    [turns, setTurns] = useState<string[]>([]),
    [active, setActive] = useState(false);
  const [proof, mark] = useState<ProofItem[]>([]);
  const current = useRef<AbortController | null>(null);
  function finish(message = "Conversation ended.") {
    current.current?.abort();
    current.current = null;
    setActive(false);
    setStatus(message);
  }
  useEffect(() => {
    const hide = () => {
      if (document.hidden && current.current) finish();
    };
    document.addEventListener("visibilitychange", hide);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      current.current?.abort();
    };
  }, []);
  async function talk() {
    if (current.current || document.hidden) return;
    const session = new AbortController();
    current.current = session;
    const { signal } = session;
    setTurns([]);
    setActive(true);
    setStatus("Connecting…");
    const limit = setTimeout(
      () => finish("One minute complete. Ready for your own voice note?"),
      60000,
    );
    let agent: ConversationAgent | undefined;
    signal.addEventListener(
      "abort",
      () => {
        clearTimeout(limit);
        void agent?.stop().catch(() => {});
      },
      { once: true },
    );
    try {
      const { ConversationAgent, InteractionType, BrowserAudioInterface } =
        await import("@sarvam/voice-agents-sdk/browser");
      if (signal.aborted) return;
      const audio = new BrowserAudioInterface();
      // A user may close the sheet while the browser permission prompt is open.
      const start = audio.start.bind(audio);
      audio.start = async (callback) => {
        if (signal.aborted) throw Error();
        try {
          await start(callback);
        } finally {
          if (signal.aborted) await audio.stop().catch(() => {});
        }
      };
      agent = new ConversationAgent({
        apiKey: "",
        baseUrl: location.origin + "/api/mira/",
        customHeaders: { "x-echo-request": "story" },
        config: {
          ...mira,
          user_identifier: crypto.randomUUID(),
          user_identifier_type: "custom",
          interaction_type: InteractionType.CALL,
          input_sample_rate: 16000,
          output_sample_rate: 16000,
        },
        audioInterface: audio,
        stateCallback: (state) => {
          if (signal.aborted) return;
          if (state === "error") {
            finish(offline);
            return;
          }
          setStatus(
            state === "speaking"
              ? "Mira is speaking"
              : state === "listening"
                ? "Listening…"
                : state === "connected"
                  ? "Connected"
                  : "Connecting…",
          );
        },
        transcriptCallback: async ({ role, content }) => {
          if (!signal.aborted && content.trim())
            setTurns((t) => [
              ...t.slice(-3),
              (role === "bot" ? "Mira" : "You") + " · " + content.slice(0, 450),
            ]);
        },
        endCallback: async () => {
          if (!signal.aborted) finish();
        },
      });
      mark([]);
      const started = performance.now();
      await agent.start();
      if (signal.aborted) {
        await agent.stop();
        return;
      }
      if (!(await agent.waitForConnect(16)) && !signal.aborted) finish(offline);
      else if (!signal.aborted)
        mark([{ service: "Voice Agents", ms: performance.now() - started }]);
    } catch {
      if (!signal.aborted) finish(offline);
    }
  }
  return (
    <>
      <h2>{ui("Talk to Mira")}</h2>
      <p>
        {ui(
          "What did you notice today? Say it aloud. Mira asks one follow-up and helps you rehearse a short voice note.",
        )}
      </p>
      {!active && (
        <p className="smallprint">
          {ui(
            "Find a safe place to stop first. Starting sends live microphone audio to Sarvam Voice Agents. Sarvam may retain call audio and transcripts. Avoid private details. Your journal stays separate.",
          )}
        </p>
      )}
      <button
        className={active ? "primary full" : "ink full"}
        onClick={() => (active ? finish() : talk())}
      >
        {active ? (
          <>
            <PhoneOff />
            {ui("End conversation")}
          </>
        ) : (
          <>
            <AudioLines />
            {ui("Start voice chat · 1 min")}
          </>
        )}
      </button>
      {status && <p role="status">{ui(status)}</p>}
      <Proof items={proof} />
      {turns.map((line, i) => (
        <p className="speechline" key={i}>
          {line}
        </p>
      ))}
      {!active && (
        <button
          className="text"
          onClick={() =>
            record(
              "What did you notice on your walk, and what did it remind you of?",
            )
          }
        >
          <Mic />
          {ui("Record in my own voice")}
        </button>
      )}
    </>
  );
}
