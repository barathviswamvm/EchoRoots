import { ArrowLeft, ArrowUpRight, AudioLines } from "lucide-react";
import { guides } from "../../lib/guides";
import { storyFor } from "../../lib/family-stories";
import mixed from "../../docs/answer-checks/after.json";
import absent from "../../docs/answer-checks/absent.json";
import integrity from "../../docs/answer-checks/integrity.json";
import Samples from "./samples";
import s from "./accuracy.module.css";

export const metadata = {
  title: "Check the answers · Walk with Amma",
  description:
    "Explore 22 real searches in 11 editions and play the fictional stories behind them.",
};

export default function Accuracy() {
  const rows = mixed.rows.map((q) => {
    const story = storyFor(q.code)!;
    const missing = absent.rows.find((r) => r.code === q.code)!;
    return {
      code: q.code,
      label: guides[q.code].native,
      title: story.title,
      src: story.audio,
      words: story.words,
      caption: story.translated,
      question: q.question,
      expected: q.expected,
      pass: q.pass,
      result: q.status,
      elapsed: q.ms,
      missing: missing.question,
      silent: missing.pass,
      rejectedMs: missing.ms,
    };
  });
  const available = Object.values(integrity).reduce(
    (sum, row) => sum + 2 * row.stories,
    0,
  );
  const total = Object.values(integrity).reduce(
    (sum, r) => sum + r.excerpts,
    0,
  );
  return (
    <main className={s.page}>
      <header>
        <a href="/judge">
          <ArrowLeft size={18} />
          Walk with Amma
        </a>
        <a href="https://github.com/barathviswamvm/EchoRoots/blob/walk-with-amma/docs/answer-benchmark.md">
          Method &amp; results <ArrowUpRight size={16} />
        </a>
      </header>
      <div className={s.tag}>
        <AudioLines size={18} /> Search baseline · 27 Dec 2026
      </div>
      <h1>Did we hear the right words?</h1>
      <p>
        We tested 11 fictional stories with questions that mix languages. For
        each story we asked about one detail in the recording and one it left
        out.
      </p>
      <div className={s.metrics}>
        <div>
          <b>
            {rows.filter((r) => r.pass).length}/{rows.length}
          </b>
          Exact answers after update
        </div>
        <div>
          <b>
            {rows.filter((r) => r.silent).length}/{rows.length}
          </b>
          Missing details declined before update
        </div>
        <div>
          <b>
            {total}/{available}
          </b>
          Clips preserved in local checks
        </div>
      </div>
      <Samples rows={rows} />
      <section className={s.method}>
        <h2>What we measured</h2>
        <p>
          The same 11 mixed-language questions improved from 8 exact answers to 11.
          Median search time fell from 1.562 seconds to 0.850 seconds. The earlier
          run had two unanswered questions and one network failure. The missing-detail
          checks below each recording are from the earlier version. Each run used
          fictional stories and a single attempt per question.
        </p>
        <p>
          Search times include the trip to the server and back. They exclude
          speaking, transcription and playback. The local checks separately
          compare all 66 prepared clips with the same audio samples in the 33
          source files.
        </p>
        <p>
          The new search index uses captions for unchanged sample scripts. Every
          live match still needs Sarvam Prism verification. This small sample
          cannot tell us how well search works across accents, noisy walks or
          personal recordings.
        </p>
      </section>
    </main>
  );
}
