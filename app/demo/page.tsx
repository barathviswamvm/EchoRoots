import { ArrowUpRight, Footprints, Download } from "lucide-react";
import Player from "./player";
import s from "./page.module.css";

const title = "Walk with Amma · Meet me halfway · Narration by ElevenLabs";
const description =
  "A walking app for families who live apart. Watch Anu unlock her mum’s voice note halfway through a walk, or tap along with the demo.";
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
            1:40 &nbsp; / &nbsp; English &amp; Tamil &nbsp; / &nbsp; English
            captions
          </div>
          <h1>
            Walk together, <span>hours apart.</span>
          </h1>
          <p>
            When I moved away, I lost my walking partner. Now Amma leaves a
            voice note halfway through her morning walk, at 175 of 350 steps.
            I hear it halfway through mine, at 750 of 1,500. Today I called her
            back, and we talked the rest of the way home.
          </p>
          <p className={s.detail}>
            Anu’s English narration was created with ElevenLabs. The film
            combines animation and app recordings with fictional voices.
            The illustration shows an ordinary phone call outside the app.
            Two browsers simulated steps and microphone input. The translation
            uses a separate recorded Sarvam response. The weekly report uses
            example data.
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
