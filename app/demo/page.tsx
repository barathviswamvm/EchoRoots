import { ArrowUpRight, Footprints, Download } from "lucide-react";
import Player from "./player";
import s from "./page.module.css";

const title = "Meet me halfway · Walk with Amma";
const description =
  "Amma walks at sunrise. Anu walks after work. Watch how one voice note brings them together at step 175 and step 750.";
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
            1:52 &nbsp; / &nbsp; English &amp; Tamil &nbsp; / &nbsp; English
            captions
          </div>
          <h1>
            Her step 175. <span>My step 750.</span>
          </h1>
          <p>
            Amma walks at sunrise. I walk after work, 400 kilometres away. She
            leaves a voice note halfway through her walk. I hear it halfway
            through mine.
          </p>
          <p className={s.detail}>
            These are recordings of the app with fictional voices and simulated
            steps. The paired walk uses two browser sessions with simulated
            microphone input. The weekly report uses example data.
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
