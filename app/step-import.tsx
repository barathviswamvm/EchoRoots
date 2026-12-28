import { useEffect, useRef, useState } from "react";
import { trailWords } from "./childhood";
import { useLanguage } from "./ui";
import { parseSteps } from "../lib/step-file.mjs";
import { pocketFile } from "../lib/pocket.mjs";
import type useWalk from "./use-walk";

export default function ImportSteps({
  w,
  onListen,
}: {
  w: ReturnType<typeof useWalk>;
  onListen: () => void;
}) {
  const { language, copy: ui } = useLanguage();
  const t = trailWords(language);
  const [raw, load] = useState("");
  const [msg, info] = useState("");
  const revision = useRef(0);
  const picker = useRef<HTMLInputElement>(null);
  const today = w.today;
  useEffect(() => {
    if (!today) return;
    function receive() {
      const hash = location.hash;
      if (hash !== "#pocket" && !hash.startsWith("#pocket=")) return;
      if (hash.startsWith("#pocket=")) {
        // Drop the count immediately. A refresh cannot reapply the link.
        history.replaceState(history.state, "", "#pocket");
        revision.current++;
        load("");
        info("");
        try {
          load(pocketFile(hash, today));
        } catch (error) {
          info((error as Error).message);
        }
      }
    }
    receive();
    window.addEventListener("hashchange", receive);
    return () => {
      window.removeEventListener("hashchange", receive);
    };
  }, [today]);
  let candidate = 0;
  let message = msg;
  if (raw) {
    try {
      candidate = parseSteps(raw, today);
      if (candidate <= w.day.steps)
        message = "Already counted. Your total is unchanged.";
    } catch (error) {
      message = (error as Error).message;
    }
  }
  const number = new Intl.NumberFormat(language + "-IN");
  const higher = candidate > w.day.steps;
  return (
    <section className="stepImport" id="pocket">
      <h1>{ui("Pocket walk")} · Android / iPhone</h1>
      {candidate > 0 && <p>{ui("Review today’s steps")}</p>}
      {candidate > 0 && !w.demo && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
            gap: 8,
          }}
        >
          {[
            [ui("In this browser"), w.day.steps],
            [ui("Step file"), candidate],
          ].map(([label, count]) => (
            <div
              key={label}
              style={{
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                overflowWrap: "anywhere",
                borderRadius: 16,
                padding: 10,
                background: "#e8f2ea",
                color: "#144f46",
              }}
            >
              <div>{label}</div>
              <strong style={{ fontSize: "clamp(1rem, 5vw, 1.5rem)" }}>
                {number.format(Number(count))}
              </strong>
            </div>
          ))}
        </div>
      )}
      {!w.demo && (!candidate || higher) && (
        <p>
          {higher
            ? ui(
                "This stops your current walk. Paired walkers will see your new total.",
              )
            : ui(
                "The higher of the two counts wins. Cadence and moving time only reflect steps timed here. Import stops the current walk.",
              )}
        </p>
      )}
      <p role="status" style={{ padding: 0, margin: 0 }}>
        {w.demo ? ui("Exit demo to import steps.") : ui(message)}
      </p>
      {message === "Imported today’s total." && !w.demo && (
        <button
          type="button"
          data-import-listen=""
          className="ink"
          style={{ minHeight: 44 }}
          onClick={onListen}
        >
          {t.title} →
        </button>
      )}
      {higher && !w.demo && (
        <div className="actions" style={{ flexWrap: "wrap", gap: 8 }}>
          <button
            className="ink"
            onClick={() => {
              try {
                w.importDay(raw);
                info("Imported today’s total.");
              } catch {
                info("Couldn’t save. Check the date and browser storage.");
              }
              load("");
            }}
          >
            {ui("Keep higher count")}
          </button>
          <button
            onClick={() => {
              load("");
              info("");
            }}
          >
            {ui("Cancel")}
          </button>
        </div>
      )}
      <button
        type="button"
        disabled={w.demo}
        className={candidate ? "stepFileButton" : "ink stepFileButton"}
        onClick={() => picker.current?.click()}
      >
        {ui("Step file")} · JSON ↑
      </button>
      <input
        hidden
        ref={picker}
        aria-label={ui("Step file")}
        type="file"
        accept=".json,application/json"
        disabled={w.demo}
        onChange={async (event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (!file) return;
          const id = ++revision.current;
          load("");
          info("");
          try {
            if (file.size > 192) throw Error();
            const text = await file.text();
            if (id !== revision.current) return;
            if (!text) throw Error();
            load(text);
          } catch {
            if (id === revision.current) info("Choose the original step file.");
          }
        }}
      />
      {!candidate && (
        <div className="phoneNotes">
          <details name="pocket-device">
            <summary>iPhone</summary>
            <p>{t.file}</p>
            <a href="https://github.com/barathviswamvm/EchoRoots/tree/walk-with-amma/ios">
              {t.ios} ↗
            </a>
          </details>
          <details name="pocket-device">
            <summary>Android</summary>
            <p>
              {ui(
                "Start in the Android app and lock the screen. Stop and review here before midnight. Paired walks will see your new total.",
              )}
            </p>
            <a href="/walk-pocket.apk" download>
              {ui("Download")} · {ui("Android 14+ test build")}
            </a>
            <br />
            <a href="https://github.com/barathviswamvm/EchoRoots/tree/walk-with-amma/android">
              {ui("Android 14 companion")}
            </a>
          </details>
        </div>
      )}
    </section>
  );
}
