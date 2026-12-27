import { ArrowUpRight, Footprints } from "lucide-react";
import { guides } from "../../lib/guides";
import Film from "./film";
import WalkMap from "./map";
import s from "./judge.module.css";

export const metadata = {
  title: "Meet Me Halfway · Walk with Amma",
  openGraph: {
    title: "Meet Me Halfway · Walk with Amma",
    description:
      "Two walking goals. One voice note. A 96-second family walk in 4K.",
    url: "https://walk-with-amma.vercel.app/judge",
    images: [
      {
        url: "https://walk-with-amma.vercel.app/halfway.jpg",
        alt: "Amma walking at sunrise in Madurai",
      },
    ],
  },
  description:
    "Walk at two different speeds, hear a family note halfway through a guided workout and build a weekly habit.",
};

export default function Judge() {
  return (
    <main className={s.page} lang="en">
      <header>
        <a href="/">
          <Footprints size={24} />
          Walk with Amma
        </a>
        <span>Hit the Gym · Sarvam Year-End Hackathon</span>
      </header>
      <h1>Meet Me Halfway</h1>
      <p>
        Amma walks at sunrise. Anu walks after work. A voice note left at step
        175 of 350 reaches Anu at step 750 of 1,500.
      </p>
      <Film />
      <div className={s.paths}>
        <a href="/#twenty">
          Try 20 steps <ArrowUpRight size={16} />
        </a>
        <a href="/#tomorrow">
          Tomorrow’s Question <ArrowUpRight size={16} />
        </a>
        <a href="/#conversation">
          Translate a voice live <ArrowUpRight size={16} />
        </a>
        <a href="/#field">
          Compare two phones <ArrowUpRight size={16} />
        </a>
        <a href="/#workout">
          Try a workout <ArrowUpRight size={16} />
        </a>
        <a href="/#family-week-demo">
          See a sample week <ArrowUpRight size={16} />
        </a>
        <a href="/accuracy">
          Check the answers <ArrowUpRight size={16} />
        </a>
        <a href="/#pocket">
          Walk with Android <ArrowUpRight size={16} />
        </a>
      </div>
      <section className={s.evidence} id="proof">
        <div>
          <small>CONTINUOUS CAPTURE · SIMULATED STEPS</small>
          <h2>Watch the lock open at 750.</h2>
          <p>
            On the left, Amma pauses at 175 of 350 steps, checks a Hindi voice
            note and sends it privately. On the right, Anu’s phone waits until
            750 of 1,500 steps to play it.
          </p>
          <p>
            Two isolated Chrome profiles ran the production build with local
            test storage and simulated motion. The clip uses the received audio.
            Outdoor accuracy and family retention still need field tests.
          </p>
          <a href="/#field">
            Run your own two-phone check <ArrowUpRight size={17} />
          </a>
        </div>
        <video
          aria-label="Uninterrupted paired workout in two browser profiles"
          controls
          playsInline
          preload="metadata"
          src="/paired-check.mp4"
          poster="/paired-check.jpg"
        >
          <track
            src="/paired-check.vtt"
            kind="captions"
            srcLang="en"
            label="English"
            default
          />
        </video>
      </section>
      <WalkMap />
      <section>
        <h2>Try a story in your language</h2>
        <p>
          Three original stories per language. Tap a question to hear its answer
          in the recording. Select two stories to make a walking challenge.
        </p>
        <div className={s.languages}>
          {Object.entries(guides).map(([code, g]) => (
            <a href={`/?lang=${code}#stories`} key={code} lang={code}>
              {g.native}
              <ArrowUpRight size={14} />
            </a>
          ))}
        </div>
      </section>
      <footer>
        <a href="/cowork">Cowork runs</a>
        <a href="https://github.com/barathviswamvm/EchoRoots/blob/walk-with-amma/docs/walking-architecture.md">
          Architecture
        </a>
        <a href="/family-workout.mp4">Earlier workout · 1:30</a>
        <a href="/beside.mp4">Walk Beside Me</a>
        <a href="/judge.mp4">One-minute film</a>
        <a href="/demo.mp4?v=walk5">Family week · 2:18</a>
      </footer>
    </main>
  );
}
