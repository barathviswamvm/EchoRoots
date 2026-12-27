"use client";
import { useCopy } from "./ui";

import Lines from "./lines";
import Duet from "./duet";
import { useState, useRef } from "react";
import {
  Mic,
  Download,
  ArrowRight,
  MailOpen,
  Share2,
  HeartHandshake,
  Footprints,
  Check,
  Upload,
} from "lucide-react";
import { save, type Memory } from "../lib/archive";
import { pack, unpack } from "../lib/relay.mjs";
import { interval } from "../lib/walk.mjs";
export const ready = (m: Memory, total: number) =>
  m.relayStart === undefined || total - m.relayStart >= interval;
export default function Relay({
  pairCard,
  memories,
  sampleAsk,
  tour,
  total,
  today,
  refresh,
  begin,
  open,
  home,
  erase,
}: {
  pairCard: React.ReactNode;
  memories: Memory[];
  sampleAsk: () => void;
  tour: () => void;
  total: number;
  today: number;
  refresh: () => Promise<void>;
  begin: () => void;
  open: (m: Memory) => void;
  home: () => void;
  erase: (m: Memory) => void;
}) {
  const ui = useCopy();

  const [note, setNote] = useState(""),
    [id, setId] = useState(""),
    [confirm, setConfirm] = useState(false),
    [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const mine = memories.filter((m) => m.clip && m.relayStart === undefined),
    chosen = mine.find((m) => m.id === id) || mine[0];
  const letters = memories.filter((m) => m.relayStart !== undefined),
    pending = letters.some((m) => !ready(m, total));
  async function receive(file: File) {
    setBusy(true);
    setNote("");
    try {
      const letter = await unpack(file, total);
      if (
        memories.some(
          (m) => m.id === letter.id || "relay-" + m.id === letter.id,
        )
      )
        return setNote("This voice note is already on this device.");
      await save(letter);
      await refresh();
      setNote("Walk received. Your next 500 steps open the story.");
    } catch {
      setNote(
        "Couldn’t open the file. Choose an original Walk with Amma JSON file and check device storage.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function send(download = false) {
    setNote("");
    setBusy(true);
    try {
      const file = await pack(chosen);
      if (!download && navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: "Walk with Amma",
          text:
            "I walked my 500. Open this file in Family relay at " +
            location.origin +
            "/#relay and walk yours.",
        });
      } else {
        const link = document.createElement("a");
        link.href = URL.createObjectURL(file);
        link.download = file.name;
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 30000);
        setNote(
          "File prepared. Send it privately with the app link and ask your partner to open Family relay → Receive a walk.",
        );
      }
      setConfirm(false);
    } catch (e) {
      if (!(e instanceof Error && e.name === "AbortError"))
        setNote(
          "Couldn’t export this note. Try a shorter note in a regular browser window.",
        );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="relay">
      <div className="tourRow">
        <div className="kicker">
          <HeartHandshake /> {ui("Family relay")}
        </div>
        <button onClick={tour}>▷ {ui("Watch the film")}</button>
      </div>
      <h1>{ui("One walk, two cities")}</h1>
      <p>
        {ui(
          "Walk 500 steps each to share a story across 1,000 steps. You can walk at different times.",
        )}
      </p>
      {pairCard}
      <RelayPreview ask={sampleAsk} />
      <div className="relaygrid">
        <div>
          <h2>
            <Footprints /> {ui("Send a walk")}
          </h2>
          <p>
            {ui(
              "Finish your first 500 steps today, then pass a voice note to someone you love.",
            )}
          </p>
          <progress value={Math.min(today, interval)} max={interval} />
          <small>
            {Math.min(today, interval)} {ui("of 500 steps today")}
          </small>
          {today < interval && (
            <button className="linkrow" onClick={home}>
              {ui("Go to today’s walk")} <ArrowRight />
            </button>
          )}
          {!!chosen && (
            <label>
              {ui("Your recording")}
              <select
                value={chosen.id}
                onChange={(e) => {
                  setId(e.target.value);
                  setConfirm(false);
                }}
              >
                {mine.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.speaker} · {m.title}
                  </option>
                ))}
              </select>
            </label>
          )}
          <button className="text" onClick={begin}>
            <Mic size={17} />
            {ui("Record a new story")}
          </button>
          {chosen && (
            <>
              <label className="consent">
                <input
                  type="checkbox"
                  checked={confirm}
                  onChange={(e) => setConfirm(e.target.checked)}
                />
                {ui(
                  "I have permission to share this recording, speaker name, transcript, translation and question. The file is readable by anyone who has it.",
                )}
              </label>
              <button
                className="ink"
                disabled={!confirm || today < interval || busy}
                onClick={() => void send()}
              >
                <Share2 /> {ui("Share walk")}
              </button>
              <button
                className="text"
                style={{ display: "flex" }}
                disabled={!confirm || today < interval || busy}
                onClick={() => void send(true)}
              >
                <Download size={17} />
                {ui("Download file")}
              </button>
            </>
          )}
        </div>
        <div>
          <h2>
            <MailOpen /> {ui("Receive a walk")}
          </h2>
          <p>
            {ui(
              "Choose the file your partner sent. Walk another 500 steps to hear their voice and record your reply.",
            )}
          </p>
          {!pending && (
            <button
              className="ink"
              disabled={busy}
              onClick={() => input.current?.click()}
            >
              <Upload /> {ui("Receive a walk")}
            </button>
          )}
          <input
            hidden
            type="file"
            ref={input}
            accept=".json,application/json"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void receive(f);
              e.target.value = "";
            }}
          />
          {letters.map((m) => (
            <div className="letter" key={m.id}>
              <b>
                {m.speaker} · {m.title}
              </b>
              {ready(m, total) ? (
                <button className="linkrow" onClick={() => open(m)}>
                  <Check /> {ui("1,000 together · Listen")} <ArrowRight />
                </button>
              ) : (
                <>
                  <progress value={total - m.relayStart!} max={interval} />
                  <button className="linkrow" onClick={home}>
                    {interval - total + m.relayStart!} {ui("steps to open")}{" "}
                    <ArrowRight />
                  </button>
                  <button className="text danger" onClick={() => erase(m)}>
                    {ui("Remove from this device")}
                  </button>
                </>
              )}
            </div>
          ))}
          <p>
            <small>
              {ui(
                "Open only files from people you trust. The step lock is a shared promise. Files are local, unencrypted and can be read outside the app.",
              )}
            </small>
          </p>
        </div>
      </div>
      {note && (
        <p role="status" className="notice">
          {note}
        </p>
      )}
      <p className="relayfoot">
        <Download size={17} />{" "}
        {ui(
          "File relays work without linking phones. Demo steps never count toward a relay.",
        )}
      </p>
    </section>
  );
}

// Deliberately separate from either person's stored totals.
function RelayPreview({ ask }: { ask: () => void }) {
  const ui = useCopy();

  const player = useRef<HTMLAudioElement>(null);
  const [stage, setStage] = useState(0);
  return (
    <div className="tryrelay">
      <div className="trailhead">
        <span className="kicker">
          <HeartHandshake />
          {ui("Solo demo · simulated")}
        </span>
        {stage > 0 && (
          <button className="text" onClick={() => setStage(0)}>
            {ui("Reset")}
          </button>
        )}
      </div>
      <div className="route-preview">
        <div>
          <b>{ui("Amma · Madurai")}</b>
          <small>
            {stage >= 1 ? "500" : "0"} {ui("steps")}
          </small>
        </div>
        <div className={"trail-line phase" + stage}>
          <Footprints size={21} />
        </div>
        <div>
          <b>{ui("You · Chennai")}</b>
          <small>
            {stage >= 2 ? "500" : "0"} {ui("steps")}
          </small>
        </div>
      </div>
      {stage < 2 ? (
        <>
          <p>
            {stage === 0
              ? ui(
                  "Try both halves on one device. Hear the story in Tamil and English, then ask a question.",
                )
              : ui(
                  "Amma sent a voice note from her morning walk. Take your half to hear it.",
                )}
          </p>
          <button className="primary" onClick={() => setStage(stage + 1)}>
            {stage === 0
              ? ui("Walk Amma’s 500 steps")
              : ui("Walk my 500 steps")}
            <ArrowRight />
          </button>
        </>
      ) : (
        <>
          <h2>{ui("1,000 steps together")}</h2>
          <p>{ui("The river path · Amma · Fictional AI narrator")}</p>
          <div className="relayPlayer">
            <div>
              <Duet
                id="amma0"
                title={ui("Demo relay story")}
                player={player}
                autoPlay
              />
              <small>{ui("Questions always play the Tamil source.")}</small>
            </div>
            <Lines player={player} id="amma0" />
          </div>
          <button className="linkrow" onClick={ask}>
            {ui("Ask about the river path")} <ArrowRight />
          </button>
        </>
      )}
    </div>
  );
}
