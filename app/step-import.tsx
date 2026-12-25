import { useState } from "react";
import { parseSteps } from "../lib/step-file.mjs";
import type useWalk from "./use-walk";
export default function ImportSteps({ w }: { w: ReturnType<typeof useWalk> }) {
  const [raw, load] = useState(""),
    [msg, info] = useState("");
  return (
    <details className="stepImport">
      <summary>Bring in steps from Android</summary>
      <p>
        Already walked with a tracker? The optional{" "}
        <a href="https://github.com/barathviswamvm/EchoRoots/tree/walk-with-amma/android">
          Android 14 companion
        </a>{" "}
        exports today’s Health Connect total. Choose that JSON file here. Review
        it before importing. The file stays on this phone. Your new total will
        sync to any connected family walks and marathon.
      </p>
      <p>
        The higher of the two counts wins. Cadence and moving time only reflect
        steps timed here. Import stops the current walk.
      </p>
      <label>
        Step file{" "}
        <input
          type="file"
          accept=".json,application/json"
          disabled={w.demo}
          onChange={async (e) => {
            load("");
            info("");
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            try {
              if (file.size > 192)
                throw Error("Choose the original step file.");
              const s = await file.text(),
                n = parseSteps(s, w.today);
              info(
                n.toLocaleString("en-IN") +
                  " steps in this file · " +
                  w.day.steps.toLocaleString("en-IN") +
                  " here",
              );
              if (n > w.day.steps) load(s);
              else info("Already counted. Your total is unchanged.");
            } catch (err) {
              info((err as Error).message);
            }
          }}
        />
      </label>
      <p role="status">{w.demo ? "Exit demo to import steps." : msg}</p>
      {raw && !w.demo && (
        <div className="actions">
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
            Use higher total
          </button>
          <button
            onClick={() => {
              load("");
              info("");
            }}
          >
            Cancel
          </button>
        </div>
      )}
    </details>
  );
}
