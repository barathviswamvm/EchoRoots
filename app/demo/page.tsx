import { ArrowUpRight, Footprints, Download } from "lucide-react";
import Player from "./player";
import s from "./page.module.css";

const title = "Walk with Amma · Meet me halfway · Narration by ElevenLabs";
const description =
  "A walking app for families who live apart. Set a goal by voice, follow a guided workout and ask a question in English to hear the answer in the original Hindi recording.";
const images = [
  {
    url: "https://walk-with-amma.vercel.app/meet-me-halfway.jpg",
    width: 1920,
    height: 1080,
    alt: "Amma in the morning sun and Anu at dusk, walking in two different cities",
  },
];

export const metadata = {
  title,
  description,
  openGraph: {
    title,
    description,
    url: "https://walk-with-amma.vercel.app/demo",
    images,
  },
  twitter: { card: "summary_large_image", title, description, images },
};

export default function Demo() {
  return (
    <main className={s.page}>
      <div className={s.bar}>
        <a className={s.brand} href="/#welcome">
          <Footprints aria-hidden size={24} />
          Walk with Amma
        </a>
        <a className={s.try} href="/judge#minute">
          Try the walk <ArrowUpRight aria-hidden size={17} />
        </a>
      </div>
      <Player />
      <div className={s.story}>
        <div>
          <div className={s.meta}>
            1:56 &nbsp; / &nbsp; English, Tamil &amp; Hindi &nbsp; / &nbsp; English
            captions
          </div>
          <h1>
            Walk together, <span>hours apart.</span>
          </h1>
          <p>
            Set a goal in Tamil, ease the pace during a guided workout and
            pair up with someone who walks at a different time. Ask in English
            and hear the answer in the original Hindi story.
          </p>
          <p className={s.detail}>
            Saaras transcribes the goal and Bulbul reads it back. Mayura
            translates a Tamil sample. Sarvam 105B finds a passage, Prism
            checks the answer and Cowork plans a walk from two stories.
          </p>
          <p className={s.detail}>
            Anu’s narration was created with ElevenLabs. The film uses
            fictional voices, simulated steps and microphone input, recorded
            Sarvam responses and an example week. Processing waits are
            shortened. Anu calls her mum outside the app.
          </p>
        </div>
        <div className={s.more}>
          <a href="/final-walk-4k.mp4" download="Walk-with-Amma-4K.mp4">
            Download 4K <Download aria-hidden size={17} />
          </a>
          <a href="/?lang=en#conversation">
            Translate a Tamil sample <ArrowUpRight aria-hidden size={17} />
          </a>
          <a href="https://github.com/barathviswamvm/EchoRoots">
            View source on GitHub <ArrowUpRight aria-hidden size={17} />
          </a>
        </div>
      </div>
    </main>
  );
}
