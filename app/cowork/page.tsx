import {
  ArrowLeft,
  ArrowUpRight,
  AudioLines,
  BadgeCheck,
  Download,
  Footprints,
  Link2,
  MailOpen,
  NotebookPen,
  Sparkles,
} from "lucide-react";
import cards from "../../public/cowork-walks.json";
import { example } from "./example";
import Payload from "./payload";
import s from "./cowork.module.css";

export const metadata = {
  title: "Walk with Amma × Sarvam Cowork",
  description:
    "Create a walking challenge with a live Sarvam Managed Agent or replay a Sunday Letter skill run.",
};

const source =
  "https://github.com/barathviswamvm/EchoRoots/blob/walk-with-amma/";
const { input, request, reply, challenge, skillSource, skill } = example;
const week = new Date(input.week + "T12:00:00Z").toLocaleDateString("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

export default function Cowork() {
  return (
    <main className={s.page} lang="en">
      <div className={s.top}>
        <a href="/" className={s.brand}>
          <AudioLines aria-hidden size={25} /> Walk with Amma
        </a>
        <a href="/#sunday">
          <ArrowLeft size={16} aria-hidden /> Open the letter
        </a>
      </div>

      <section className={s.hero} aria-labelledby="letter-title">
        <div className={s.tag}>
          <MailOpen aria-hidden size={17} /> Sarvam Cowork · Managed Agent +
          saved skill
        </div>
        <h1 id="letter-title">
          Two memories.
          <br />
          One new walk.
        </h1>
        <p>
          Pick two fictional stories. Our deployed Cowork agent turns them into
          a listening or looking challenge for your next 500 steps. Below, see
          the separate Sunday Letter skill.
        </p>
        <div className={s.actions}>
          <a className={s.primary} href="/#stories">
            Try the live agent <ArrowUpRight size={17} aria-hidden />
          </a>
          <a className={s.download} href="/cowork-walks.json" download>
            <Download size={16} aria-hidden /> Agent results
          </a>
          <a href="/judge">Watch one minute ↗</a>
        </div>
      </section>

      <section className={s.panel}>
        <div className={s.tag}>
          <Footprints size={16} /> Saved Managed Agent runs · Sarvam 105B
        </div>
        <h2>What would you notice on the way home?</h2>
        <p>
          These three test walks used fictional stories. Only two story IDs
          leave the phone. The server looks up the text, calls the agent and
          checks the result. The walking cue must come from one of the stories.
          The question opens after 500 new steps.
        </p>
        <div className={s.walkCards}>
          {(
            [
              ["Hindi", "hi", "Street cricket + the kulfi cart"],
              ["Tamil", "ta", "School race + breakfast"],
              ["English", "en", "The blue gate + our first lap"],
            ] as const
          ).map(([lang, code, pair]) => (
            <div key={code}>
              <small>{pair}</small>
              <b lang={code}>{cards[lang].title}</b>
              <p lang={code}>{cards[lang].notice}</p>
              <a href={`/?lang=${code}#stories`}>Try {lang} ↗</a>
            </div>
          ))}
        </div>
        <p>
          <a href={source + "lib/walking-agent.mjs"}>
            Agent settings and run loop
          </a>{" "}
          · <a href={source + "app/api/cowork/route.ts"}>Request checks</a> ·{" "}
          <a href={source + "docs/walking-architecture.md"}>Architecture</a>
        </p>
      </section>
      <h2 className={s.skillTitle}>Amma’s Sunday Letter</h2>
      <p className={s.disclosure}>
        This separate skill used a manual handoff. We pasted the request into
        Cowork and brought the reply back into the app. Replaying it here sends
        nothing to Cowork. For a connected agent,{" "}
        <a href="#mcp">see the MCP tools</a>.
      </p>

      <div className={s.columns}>
        <section className={s.panel}>
          <div className={s.tag}>
            <NotebookPen size={17} aria-hidden /> 01 · From the walker
          </div>
          <h2>Two memories</h2>
          <p>
            Week ending <time dateTime={input.week}>{week}</time>
          </p>
          <div className={s.numbers}>
            <span>
              <b>{input.steps.toLocaleString("en-IN")}</b> steps
            </span>
            <span>
              <b>{input.flowers}</b> flowers
            </span>
            <span>{input.language}</span>
          </div>
          <div className={s.quotes} translate="no">
            {input.excerpts.map((excerpt: string) => (
              <blockquote key={excerpt}>{excerpt}</blockquote>
            ))}
          </div>
          <Payload
            title="Exact request to Cowork"
            text={request}
            action="Copy request"
          />
        </section>

        <section className={s.panel}>
          <div className={s.tag}>
            <Sparkles size={17} aria-hidden /> 02 · From Sarvam Cowork
          </div>
          <h2>The Sunday Letter</h2>
          <p>
            Written with{" "}
            <a href={skillSource}>
              <code>{skill}</code>
            </a>
          </p>
          <blockquote className={s.paper} translate="no">
            {reply.letter}
          </blockquote>
          <p className={s.checked}>
            <BadgeCheck size={18} aria-hidden /> The app checked the week and
            reply format. It kept the walker’s original totals.
          </p>
          <Payload
            title="Saved reply from Cowork"
            text={JSON.stringify(reply, null, 2)}
            action="Copy reply"
          />
        </section>
      </div>

      <section className={s.challenge}>
        <div>
          <div className={s.tag}>
            <Footprints size={17} aria-hidden /> 03 · Back on the trail
          </div>
          <h2>The next {challenge.newSteps} steps</h2>
          <p>
            Pin the letter to Today to start a new walk. When you finish, stop
            somewhere safe and record your answer.
          </p>
          <p className={s.caption}>
            This preview leaves your step count unchanged.
          </p>
        </div>
        <div className={s.note}>
          <span>During the walk</span>
          <blockquote translate="no">{challenge.whileWalking}</blockquote>
          <details>
            <summary>See the question at step {challenge.newSteps}</summary>
            <blockquote translate="no">{challenge.reflection}</blockquote>
          </details>
        </div>
      </section>

      <section className={s.replay} id="replay">
        <h2>Run the skill yourself</h2>
        <ol>
          <li>
            <a href="/amma-sunday-letter.zip" download>
              Download the skill ZIP
            </a>{" "}
            and unzip it. In{" "}
            <a href="https://indus.sarvam.ai/indus/skills">Cowork Skills</a>,
            choose <b>New skill → Upload</b> and select <code>SKILL.md</code>.
          </li>
          <li>
            Copy the exact request above into a new{" "}
            <a href="https://indus.sarvam.ai/indus/">Cowork chat</a>. If
            prompted, choose <b>Use → Continue</b>. Each run can produce
            different wording.
          </li>
          <li>
            <a href="/#sunday">Open Sunday Letter</a>, choose{" "}
            <b>Try the sample in Cowork</b>, paste the JSON reply and select{" "}
            <b>Preview letter</b>. To replay without a Cowork account, choose{" "}
            <b>Use saved sample reply</b>.
          </li>
        </ol>
        <div className={s.links}>
          <a href={skillSource}>Skill source</a>
          <a href={source + "lib/sunday.mjs"}>Exporter and importer</a>
          <a href={source + "app/sunday.tsx"}>App workflow</a>
          <a href={source + "tests/letter-proof.test.mjs"}>Replay tests</a>
        </div>
      </section>
      <section className={`${s.panel} ${s.connector}`} id="mcp">
        <div className={s.tag}>
          <Link2 size={17} aria-hidden /> Optional · Read-only MCP connector
        </div>
        <h2>Let an agent compare two weeks</h2>
        <p>
          Use this public server with an MCP client or add it to a Sarvam
          Managed Agent. Sarvam reviews new servers before use. The example
          above is a separate Cowork skill run.
        </p>
        <code className={s.endpoint} translate="no">
          https://walk-with-amma.vercel.app/api/mcp
        </code>
        <div className={s.columns}>
          <div>
            <h3>Plan a walk in Hindi</h3>
            <p>
              <code>compare_walk_weeks</code> compares daily totals and returns
              guided intervals. In this example the walker logged 1,450 more
              steps this week. Their usual active day was 600 steps.
            </p>
            <Payload
              title="Sample tool arguments"
              action="Copy comparison"
              text={JSON.stringify(
                {
                  previous: [300, 0, 500, 600, 100, 0, 450],
                  current: [500, 0, 700, 600, 500, 0, 1100],
                  language: "Hindi",
                  minutes: 5,
                },
                null,
                2,
              )}
            />
          </div>
          <div>
            <h3>Bring the answer back</h3>
            <p>
              Call <code>prepare_sunday_walk</code> with <code>{"{}"}</code>.
              Paste just the <code>savedReply</code> object into{" "}
              <a href="/#sunday">the app’s sample</a> to check the letter. For
              your own week, use a totals-only packet with empty excerpts.
            </p>
          </div>
        </div>
        <p>
          Neither tool can read your account or record a walk. Share only totals
          you choose to send. Keep family stories and audio private.
        </p>
        <div className={s.links}>
          <a href={source + "cowork/README.md"}>Connect a server</a>
          <a href={source + "lib/walk-mcp.mjs"}>Tool source</a>
          <a href={source + "tests/walk-mcp.test.mjs"}>Protocol tests</a>
          <a href="https://docs.sarvam.ai/managed-agents/features/mcp-connectors">
            Sarvam connector guide
          </a>
        </div>
      </section>
    </main>
  );
}
