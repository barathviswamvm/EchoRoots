"use client";
import { impactWords } from "./walking-impact";
import { useState, useRef } from "react";
import { Files } from "lucide-react";
import { useLanguage } from "./ui";
import { walkWords } from "../lib/return-copy";
import { compareWalks } from "../lib/pilot.mjs";
import { guides } from "../lib/guides";

export default function FieldCompare() {
  const { language, copy } = useLanguage(),
    t = walkWords(language);
  const [reports, set] = useState<ReturnType<typeof compareWalks>>([]),
    [error, warn] = useState(false);
  const version = useRef(0);
  const clock = (n: number | null) => (n === null ? "—" : n + " s");
  async function load(files: File[]) {
    const id = ++version.current;
    warn(false);
    set([]);
    try {
      if (files.length !== 2 || files.some((f) => f.size > 4096)) throw Error();
      const rows = compareWalks(
        await Promise.all(files.map(async (f) => JSON.parse(await f.text()))),
      );
      if (id === version.current) set(rows);
    } catch {
      if (id === version.current) warn(true);
    }
  }
  return (
    <details
      className="compareChecks"
      onToggle={(e) => {
        if (!e.currentTarget.open) {
          version.current++;
          set([]);
          warn(false);
        }
      }}
    >
      <summary>{t.compare}</summary>
      <p>{t.hint}</p>
      <label className="fieldFile">
        <Files size={18} />
        {t.compare}
        <input
          aria-label={t.compare}
          type="file"
          multiple
          accept=".json,application/json"
          onChange={(e) => {
            const files = Array.from(e.target.files || []);
            e.target.value = "";
            void load(files);
          }}
        />
      </label>
      {error && <p role="alert">{t.error}</p>}
      <div aria-live="polite">
        {reports.map((r, i) => (
          <dl key={i}>
            <div>
              <dt>
                {t.phone} {i + 1}
              </dt>
              <dd>{guides[r.lang].native}</dd>
            </div>
            <div>
              <dt>{copy("Walk with family")}</dt>
              <dd>{clock(r.pairVisibleSec)}</dd>
            </div>
            <div>
              <dt>{copy("Play original recording")}</dt>
              <dd>{clock(r.firstIncomingPlaybackSec)}</dd>
            </div>
            <div>
              <dt>{impactWords(language).playStep}</dt>
              <dd>{r.unlockStep!==undefined && r.firstPlaybackStep!==undefined ? "🔓 "+r.unlockStep+" → ▶ "+r.firstPlaybackStep+" (+"+(r.firstPlaybackStep-r.unlockStep)+")" : r.firstPlaybackStep ?? "—"}</dd>
            </div>
            <div>
              <dt>
                {copy("Phone count")} / {copy("Your count")}
              </dt>
              <dd>
                {r.deviceStepDelta} / {r.manualSteps ?? "—"}
              </dd>
            </div>
            <div>
              <dt>Δ</dt>
              <dd>
                {r.count
                  ? (r.count.difference > 0 ? "+" : "") +
                    r.count.difference +
                    " · " +
                    r.count.relative.toLocaleString(language + "-IN", {
                      style: "percent",
                      maximumFractionDigits: 1,
                    })
                  : "—"}
              </dd>
            </div>
            <div>
              <dt>{t.next}</dt>
              <dd>{r.nextDayWalkingObserved ? t.observed : t.absent}</dd>
            </div>
          </dl>
        ))}
      </div>
    </details>
  );
}
