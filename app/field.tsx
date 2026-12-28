"use client";
import { impactWords } from "./walking-impact";
import { useEffect, useRef, useState } from "react";
import { ClipboardCheck, Check, Download, Trash2, X } from "lucide-react";
import type { z } from "zod";
import { useLanguage } from "./ui";
import { trial, observe, exportTrial, compareCounts } from "../lib/pilot.mjs";
import "./field.css";
import FieldStudy, { studyWords } from "./field-study";
import FieldCompare from "./field-compare";
import { parseManualCount } from "../lib/device-check.mjs";
const text: Record<string, string> = {
  en: "Only this device keeps the time to pair, start walking and play a received note, step counts and whether you walk again tomorrow. No audio or names. Avoid importing steps during the check.",
  hi: "जुड़ने, चलने और मिला संदेश सुनने का समय, कदम और अगले दिन की सैर की जानकारी इसी फ़ोन पर रहेगी। नाम या आवाज़ नहीं। जाँच के दौरान कदम आयात न करें।",
  ta: "இணைய, நடக்க, வந்த குரலைக் கேட்க எடுத்த நேரம், அடிகள், மறுநாள் நடந்த விவரம் இந்தக் கைப்பேசியில் மட்டும் இருக்கும். பெயர், குரல் சேமிக்கப்படாது. சோதனையில் அடிகளை இறக்குமதி செய்யாதீர்கள்.",
  te: "జత కావడం, నడక, వచ్చిన సందేశం వినడానికి పట్టిన సమయం, అడుగులు, మరుసటి రోజు నడక సమాచారం ఈ ఫోన్‌లోనే ఉంటాయి. పేర్లు, ఆడియో ఉండవు. పరీక్షలో అడుగులు దిగుమతి చేయవద్దు.",
  kn: "ಜೋಡಣೆ, ನಡಿಗೆ ಆರಂಭ, ಬಂದ ಧ್ವನಿ ಕೇಳಲು ತೆಗೆದುಕೊಂಡ ಸಮಯ, ಹೆಜ್ಜೆಗಳು ಮತ್ತು ಮರುದಿನದ ನಡಿಗೆಯ ಮಾಹಿತಿ ಈ ಫೋನ್‌ನಲ್ಲೇ ಇರುತ್ತದೆ. ಹೆಸರು, ಧ್ವನಿ ಉಳಿಯುವುದಿಲ್ಲ. ಪರೀಕ್ಷೆಯಲ್ಲಿ ಹೆಜ್ಜೆಗಳನ್ನು ಆಮದು ಮಾಡಬೇಡಿ.",
  ml: "ബന്ധിപ്പിക്കാനും നടക്കാനും ലഭിച്ച സന്ദേശം കേൾക്കാനും എടുത്ത സമയം, ചുവടുകൾ, പിറ്റേന്നത്തെ നടത്തം എന്നിവ ഈ ഫോണിൽ മാത്രം. പേരും ശബ്ദവും സൂക്ഷിക്കില്ല. പരിശോധനയിൽ ചുവടുകൾ ഇറക്കുമതി ചെയ്യരുത്.",
  bn: "জোড়া লাগা, হাঁটা শুরু ও বার্তা শোনার সময়, পা গোনা ও পরদিনের হাঁটার তথ্য শুধু এই ফোনে থাকবে। নাম বা অডিও নয়। পরীক্ষায় পদক্ষেপ আমদানি করবেন না।",
  mr: "जोडणी, चालणे आणि आलेला संदेश ऐकण्यासाठी लागलेला वेळ, पावले व उद्याच्या चालीची नोंद याच फोनवर राहील. नाव किंवा आवाज नाही. चाचणीत पावले आयात करू नका.",
  gu: "જોડાવા, ચાલવા અને મળેલો સંદેશ સાંભળવા લાગેલો સમય, પગલાં અને બીજા દિવસની ચાલની નોંધ આ ફોનમાં જ રહેશે. નામ કે અવાજ નહીં. તપાસમાં પગલાં આયાત ન કરો.",
  pa: "ਜੁੜਨ, ਤੁਰਨ ਤੇ ਮਿਲਿਆ ਸੁਨੇਹਾ ਸੁਣਨ ਦਾ ਸਮਾਂ, ਕਦਮ ਤੇ ਅਗਲੇ ਦਿਨ ਤੁਰਨ ਦੀ ਜਾਣਕਾਰੀ ਸਿਰਫ਼ ਇਸ ਫ਼ੋਨ ਤੇ ਰਹੇਗੀ। ਨਾਮ ਜਾਂ ਆਵਾਜ਼ ਨਹੀਂ। ਜਾਂਚ ਦੌਰਾਨ ਕਦਮ ਆਯਾਤ ਨਾ ਕਰੋ।",
  or: "ଯୋଡ଼ିବା, ଚାଲିବା ଓ ଆସିଥିବା ବାର୍ତ୍ତା ଶୁଣିବାକୁ ଲାଗିଥିବା ସମୟ, ପାଦ ଓ ଆଗାମୀ ଦିନର ଚାଲିବାର ତଥ୍ୟ କେବଳ ଏହି ଫୋନରେ ରହିବ। ନାମ କି ସ୍ୱର ନୁହେଁ। ପରୀକ୍ଷାରେ ପାଦ ଆମଦାନୀ କରନ୍ତୁ ନାହିଁ।",
};
const key = "amma:field:v1";
type Run = z.infer<typeof trial>;
export default function Field({
  day,
  goal,
  paired,
  walking,
  steps,
  go,
}: {
  day: string;
  goal: number;
  paired: boolean;
  walking: boolean;
  steps: number;
  go: () => void;
}) {
  const { copy: ui, language } = useLanguage(),
    ref = useRef<HTMLDialogElement>(null);
  const labels = studyWords(language);
  const [run, set] = useState<Run | null>(null),
    [manual, count] = useState(""),
    [failed, warn] = useState(false);
  useEffect(() => {
    try {
      const r = trial.safeParse(
        JSON.parse(localStorage.getItem(key) || "null"),
      );
      if (r.success) set(r.data);
    } catch {}
    function open() {
      if (location.hash === "#field") ref.current?.showModal();
      else if (ref.current?.open) close();
    }
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, []);
  const live = run?.stopped === null && run.date === day;
  function close() {
    ref.current?.querySelectorAll("details").forEach((el) => (el.open = false));
    ref.current?.close();
    if (location.hash === "#field")
      history.replaceState(null, "", location.pathname + location.search);
  }
  function save(v: Run | null) {
    try {
      if (v) localStorage.setItem(key, JSON.stringify(v));
      else localStorage.removeItem(key);
      set(v);
      warn(false);
      return true;
    } catch {
      warn(true);
      return false;
    }
  }
  function update(heard = false, stop = false, unlockedAt?: number) {
    if (!run || !day) return;
    const next = observe(run, {
      day,
      steps,
      paired,
      walking,
      heard,
      unlockedAt,
      now: Date.now(),
      stop,
      manual: parseManualCount(manual, 5),
    });
    if (JSON.stringify(run) !== JSON.stringify(next)) save(next);
  }
  useEffect(() => {
    update();
  }, [day, steps, paired, walking, run?.started]);
  useEffect(() => {
    const heard = (e: Event) => update(true, false, (e as CustomEvent).detail);
    window.addEventListener("beside:heard", heard);
    return () => window.removeEventListener("beside:heard", heard);
  });
  useEffect(() => {
    const mark = () => {
      if (live && run) save({ ...run, imported: true });
    };
    window.addEventListener("amma:step-import", mark);
    return () => window.removeEventListener("amma:step-import", mark);
  });
  function start() {
    if (
      save({
        date: day,
        started: Date.now(),
        paired: paired ? 0 : null,
        walking: walking ? 0 : null,
        heard: null,
        phone: 0,
        startCount: steps,
        startGoal: goal,
        manual: null,
        returned: false,
        stopped: null,
      })
    ) {
      close();
      go();
    }
  }
  function download() {
    if (!run) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(exportTrial(run, language), null, 2)], {
        type: "application/json",
      }),
    );
    a.download = "walk-check.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  const comparison = run && compareCounts(run.phone, run.manual);
  const deltaLabel: Record<string, string> = {
    en: "Phone minus your count",
    hi: "फ़ोन और आपकी गिनती का अंतर",
    ta: "உங்கள் எண்ணிக்கையுடன் உள்ள வேறுபாடு",
    te: "మీ లెక్కతో తేడా",
    kn: "ನಿಮ್ಮ ಎಣಿಕೆಗೆ ವ್ಯತ್ಯಾಸ",
    bn: "আপনার গণনার সঙ্গে পার্থক্য",
    or: "ଆପଣଙ୍କ ଗଣନାରୁ ତଫାତ",
    pa: "ਤੁਹਾਡੀ ਗਿਣਤੀ ਨਾਲ ਫ਼ਰਕ",
    gu: "તમારી ગણતરીથી તફાવત",
    mr: "तुमच्या मोजणीतील फरक",
    ml: "നിങ്ങളുടെ എണ്ണവുമായുള്ള വ്യത്യാസം",
  };
  const clock = (v: number | null) => (v === null ? "—" : v + " s");
  return (
    <>
      <button className="fieldOpen" onClick={() => ref.current?.showModal()}>
        <ClipboardCheck size={16} />
        {ui("Check two phones")}
        {live && (
          <small>
            {" "}
            · {run.phone} {ui("Steps")}
          </small>
        )}
      </button>
      <dialog
        className="fieldCheck"
        ref={ref}
        onCancel={close}
        aria-labelledby="fieldTitle"
      >
        <button className="round" aria-label={ui("Close")} onClick={close}>
          <X />
        </button>
        <h2 id="fieldTitle">{ui("Check two phones")}</h2>
        {!run && <p className="fieldSteps">{labels[1]}</p>}
        <p>{text[language]}</p>
        {failed && (
          <p role="alert">
            {ui("Preferences couldn’t be saved on this device.")}
          </p>
        )}
        {!run ? (
          <button className="fieldStart" disabled={!day} onClick={start}>
            <ClipboardCheck />
            {ui("Start check")}
          </button>
        ) : (
          <>
            <dl>
              {[
                [ui("Walk with family"), clock(run.paired)],
                [ui("Start walking"), clock(run.walking)],
                [ui("Play original recording"), clock(run.heard)],
                [
                  impactWords(language).playStep,
                  run.unlockedAt !== undefined && run.playbackStep != null
                    ? "🔓 " +
                      run.unlockedAt +
                      " → ▶ " +
                      run.playbackStep +
                      " (+" +
                      (run.playbackStep - run.unlockedAt) +
                      ")"
                    : (run.playbackStep ?? "—"),
                ],
                [ui("Phone count"), run.phone],
                [ui("Your count"), run.manual ?? "—"],
                [ui("Walk complete"), clock(run.stopped)],
              ].map(([label, n], i) => (
                <div key={i}>
                  <dt>{label}</dt>
                  <dd>{n}</dd>
                </div>
              ))}
            </dl>
            {comparison && (
              <div className="fieldDelta" role="status">
                <span>{deltaLabel[language] ?? deltaLabel.en}</span>
                <b>
                  {comparison.difference.toLocaleString(language + "-IN", {
                    signDisplay: "exceptZero",
                  })}{" "}
                  {ui("steps")} ·{" "}
                  {comparison.relative.toLocaleString(language + "-IN", {
                    style: "percent",
                    maximumFractionDigits: 1,
                    signDisplay: "exceptZero",
                  })}
                </b>
                <small>
                  {run.phone} − {run.manual} = {comparison.difference}
                </small>
              </div>
            )}
            {live ? (
              <>
                {run.paired !== null && (
                  <fieldset className="fieldAid">
                    <legend>{labels[2]}</legend>
                    {[false, true].map((a, i) => (
                      <button
                        type="button"
                        key={i}
                        aria-pressed={run.aided === a}
                        onClick={() =>
                          save({
                            ...run,
                            aided: run.aided === a ? undefined : a,
                          })
                        }
                      >
                        {labels[3 + i]}
                      </button>
                    ))}
                  </fieldset>
                )}
                <label>
                  {ui("How many did you count?")}
                  <input
                    value={manual}
                    inputMode="numeric"
                    aria-invalid={!!manual && !parseManualCount(manual, 5)}
                    placeholder="1 – 99999"
                    onChange={(e) => count(e.target.value)}
                  />
                </label>
                <button
                  className="fieldStart"
                  disabled={!!manual && !parseManualCount(manual, 5)}
                  onClick={() => update(false, true)}
                >
                  <Check />
                  {ui("Finish check")}
                </button>
              </>
            ) : (
              <button className="fieldStart" onClick={download}>
                <Download />
                {ui("Download")} · JSON
              </button>
            )}
            <button
              className="fieldErase"
              onClick={() => {
                save(null);
                count("");
              }}
            >
              <Trash2 size={17} />
              {ui("Remove saved copy")}
            </button>
          </>
        )}
        <FieldCompare />
        <FieldStudy />
      </dialog>
    </>
  );
}
