"use client";
import { useRef, useState } from "react";
import { Download, Files, Check } from "lucide-react";
import words from "../lib/field-study-copy.json";
import { fieldStudy, rehearsal } from "../lib/pilot.mjs";
import { useLanguage } from "./ui";

export const studyWords = (code: string) =>
  words[code as keyof typeof words] || words.en;
export default function FieldStudy() {
  const { language, copy } = useLanguage(),
    t = studyWords(language);
  const [groups, put] = useState<Record<number, unknown[]>>({}),
    [failed, warn] = useState(false),
    [physical, confirm] = useState(false);
  const [example, simulate] = useState(false);
  const rev = useRef(0),
    [pending, busy] = useState(false);
  const rows = Object.values(groups),
    stats = rows.length ? fieldStudy(rows) : example ? rehearsal() : null;
  function clear() {
    ++rev.current;
    simulate(false);
    put({});
    warn(false);
    busy(false);
    confirm(false);
  }
  async function load(i: number, files: File[]) {
    const v = ++rev.current;
    warn(false);
    busy(true);
    confirm(false);
    const next = { ...groups };
    delete next[i];
    put(next);
    try {
      if (files.length !== 2 || files.some((f) => f.size > 4096)) throw Error();
      const pair = await Promise.all(
        files.map(async (f) => JSON.parse(await f.text())),
      );
      if (v !== rev.current) return;
      fieldStudy([...Object.values(next), pair]);
      put({ ...next, [i]: pair });
    } catch {
      if (v === rev.current) warn(true);
    } finally {
      if (v === rev.current) busy(false);
    }
  }
  function download() {
    if (example || !physical || !stats || stats.pairs !== 3) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob(
        [
          JSON.stringify(
            {
              format: "amma-pilot-summary-v1",
              source: "self-reported phone walks",
              ...stats,
            },
            null,
            2,
          ),
        ],
        { type: "application/json" },
      ),
    );
    a.download = "walk-study.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  return (
    <details
      className="fieldStudy"
      data-study=""
      onToggle={(e) => {
        if (!e.currentTarget.open) clear();
      }}
    >
      <summary>{t[0]}</summary>
      {!example && (
        <>
          <p>{t[6]}</p>
          <div className="fieldCount" role="status">
            <span>
              {t[0]} · {rows.length} / 3
            </span>
            <progress value={rows.length} max={3} aria-label={t[0]} />
          </div>
        </>
      )}
      {!pending && !rows.length && (
        <button
          type="button"
          className="fieldErase"
          data-study-example=""
          aria-pressed={example}
          onClick={() => {
            warn(false);
            simulate(!example);
          }}
        >
          {example
            ? copy("Close")
            : copy("Preview") + " · " + copy("Simulated steps · Nothing saved")}
        </button>
      )}
      {!example && (
        <div className="studyChoices">
          {[0, 1, 2].map((i) => (
            <label key={i} className="fieldFile" data-ok={!!groups[i]}>
              {groups[i] ? <Check size={17} /> : <Files size={17} />} {t[5]}{" "}
              {i + 1}
              <input
                type="file"
                multiple
                aria-label={t[5] + " " + (i + 1)}
                disabled={pending}
                accept=".json,application/json"
                onChange={(e) => {
                  const files = Array.from(e.target.files || []);
                  e.target.value = "";
                  void load(i, files);
                }}
              />
            </label>
          ))}
        </div>
      )}
      {failed && <p role="alert">{t[11]}</p>}
      <div
        aria-live="polite"
        data-study-source={example ? "simulation" : "phones"}
      >
        {example && <strong>{copy("Simulated steps · Nothing saved")}</strong>}
        {!stats ? (
          <p>{t[13]}</p>
        ) : (
          <dl>
            {[stats.unaided, stats.finished, stats.onStep].map((row, i) => (
              <div key={i}>
                <dt>{t[7 + i]}</dt>
                <dd>{row[1] ? row.join(" / ") : "—"}</dd>
              </div>
            ))}
            <div>
              <dt>
                {t[10]} (n={stats.counted})
              </dt>
              <dd>{stats.meanAbsoluteError ?? "—"}</dd>
            </div>
            <div>
              <dt>{t[14]}</dt>
              <dd>
                {stats.nextDayObserved} / {stats.phones}
              </dd>
            </div>
          </dl>
        )}
      </div>
      {!example && stats?.pairs === 3 && (
        <>
          <label>
            <input
              type="checkbox"
              checked={physical}
              onChange={(e) => confirm(e.target.checked)}
            />
            {t[12]}
          </label>
          <button
            type="button"
            disabled={!physical}
            onClick={download}
            className="fieldStart"
          >
            <Download size={18} />
            {copy("Download")} · JSON
          </button>
        </>
      )}
      {!example && stats && (
        <button type="button" className="fieldErase" onClick={clear}>
          {copy("Cancel")}
        </button>
      )}
    </details>
  );
}
