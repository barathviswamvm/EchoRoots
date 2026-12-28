import { ArrowUpRight, Footprints } from "lucide-react";
import { guides } from "../../lib/guides";
import Film from "./film";
import Experience from "./experience";
import WalkMap from "./map";
import s from "./judge.module.css";

export const metadata = {
  title: "Meet Me Halfway · Walk with Amma",
  openGraph: {
    title: "Meet Me Halfway · Walk with Amma",
    description:
      "Try the halfway unlock in 11 languages. Hear a family note, count the steps that follow and plan tomorrow’s reply.",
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
      <h1>Would I walk farther for a voice from home?</h1>
      <p>
        Amma leaves a note at 175 of 350 steps. Anu hears it at 750 of 1,500.
        Turn on sound and take the last step to halfway.
      </p>
      <div className={s.spotlight}>
        <Experience />
        <section id="film" className={s.reel} aria-labelledby="feature-film">
          <small>60 SECONDS · ENGLISH CAPTIONS</small>
          <h2 id="feature-film">After Amma spoke</h2>
          <video
            aria-label="After Amma spoke, a guided walk with a fictional English voice"
            poster="/farther.jpg"
            width="1920"
            height="1080"
            controls
            playsInline
            preload="none"
            src="/farther.mp4"
          >
            <track
              default
              label="English"
              kind="captions"
              srcLang="en"
              src="/farther.vtt"
            />
          </video>
          <p>
            Follow Anu from step 749 to 990. Hear an excerpt, see how the app
            counts steps after playback and leave a question for tomorrow.
            Simulated motion and fictional voices. Real phone-pair results are
            pending.
          </p>
          <a href="/#personal">
            Pick a name and hear a note <ArrowUpRight size={16} />
          </a>
          <a href="#proof">
            Check the continuous paired walk <ArrowUpRight size={16} />
          </a>
          <a href="#how-it-works">
            Explore the eleven integrations <ArrowUpRight size={16} />
          </a>
        </section>
      </div>
      <div className={s.paths}>
        <a href="/#routine">
          Preview a routine <ArrowUpRight size={16} />
        </a>
        <a href="/?experiment=example#impact">
          Compare seven days <ArrowUpRight size={16} />
        </a>
        <a href="/#field">
          Try three simulated pairs <ArrowUpRight size={16} />
        </a>
        <a href="/#future">
          Record a future note <ArrowUpRight size={16} />
        </a>
        <a href="/?lang=ta#workout">
          Try the Tamil workout <ArrowUpRight size={16} />
        </a>
        <a href="/#family-report-demo">
          Read the family report <ArrowUpRight size={16} />
        </a>
        <a href="#tomorrow">
          See you tomorrow <ArrowUpRight size={16} />
        </a>
        <a href="#full-film">
          Watch in 4K <ArrowUpRight size={16} />
        </a>
      </div>
      <section className={s.proofRow} aria-label="What we tested">
        <a href="#proof">
          <b>749 → 750</b> Watch a paired unlock in two browsers
        </a>
        <a href="https://github.com/barathviswamvm/EchoRoots/blob/walk-with-amma/docs/goal-checks.md">
          <b>3 of 3</b> Synthetic 500-step requests after a phrasing fix
        </a>
        <a href="/#field">
          <b>Two phones</b> Run the field check. Volunteer results pending.
        </a>
      </section>
      <h2 id="full-film">The full walk in 4K</h2>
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
          Walk outdoors <ArrowUpRight size={16} />
        </a>
        <a href="/#generations">
          Walk with three generations <ArrowUpRight size={16} />
        </a>
        <a href="/accuracy">
          Check the answers <ArrowUpRight size={16} />
        </a>
        <a href="/#pocket">
          Import phone steps <ArrowUpRight size={16} />
        </a>
      </div>
      <section className={s.evidence} id="tomorrow" aria-labelledby="next-walk">
        <div>
          <small>NEXT-DAY REPLIES · 60 SECONDS · ENGLISH CAPTIONS</small>
          <h2 id="next-walk">See you tomorrow</h2>
          <p>
            Try 20 steps. Ask a question in English that Maa reads in Hindi.
            Tomorrow her voice meets you halfway.
          </p>
          <p>
            The paired walk uses two browsers, simulated motion and a simulated
            date. At 0:34, hear separate fictional stories from a live Tamil and
            Hindi translation test.
          </p>
          <a href="/#twenty">
            Try your first 20 steps <ArrowUpRight size={17} />
          </a>
        </div>
        <video
          aria-label="See you tomorrow, one minute with Walk with Amma"
          controls
          playsInline
          preload="none"
          width="1920"
          height="1080"
          style={{ height: "auto", aspectRatio: "16 / 9" }}
          src="/tomorrow.mp4"
          poster="/tomorrow.jpg"
        >
          <track
            src="/tomorrow.vtt"
            kind="captions"
            srcLang="en"
            label="English"
            default
          />
          <a href="/tomorrow.mp4">Open the one-minute film</a>
        </video>
      </section>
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
        <a href="https://github.com/barathviswamvm/EchoRoots/blob/walk-with-amma/docs/goal-checks.md">
          Goal checks
        </a>
        <a href="/#voice-goal">Set a voice goal</a>
        <a href="/#impact">Compare your walks</a>
        <a href="/#childhood">Try the three stops</a>
        <a href="/childhood.mp4">Walk Through My Childhood</a>
        <a href="/one-more-step.mp4">One More Step</a>
        <a href="/#family-week-demo">Sample week</a>
        <a href="/family-workout.mp4">Earlier workout · 1:30</a>
        <a href="/beside.mp4">Walk Beside Me</a>
        <a href="/judge.mp4">One-minute film</a>
        <a href="/demo.mp4?v=walk5">Family week · 2:18</a>
      </footer>
    </main>
  );
}
