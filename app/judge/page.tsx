import { ArrowUpRight, Footprints } from "lucide-react";
import { guides } from "../../lib/guides";
import Film from "./film";
import s from "./judge.module.css";

export const metadata = {
  title: "One minute with Walk with Amma",
  description:
    "See two family walks unlock a recording, then make tomorrow’s challenge with Sarvam Cowork.",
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
      <h1>Two cities. One walking habit.</h1>
      <p>
        Walk 500 steps each, even hours apart. Hear a family story, then take a
        question on your next walk.
      </p>
      <Film />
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
        <a href="/demo.mp4?v=walk5">Full film · 2:18</a>
      </footer>
    </main>
  );
}
