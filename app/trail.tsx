"use client";
import { FutureReminder, futureTitle } from "./future-self";
import { MailOpen } from "lucide-react";
import { trailWords } from "./childhood";
import { firstTwentyTitle } from "./first-twenty";
import { walkWords } from "../lib/return-copy";
import Comeback from "./comeback";
import { openTomorrow } from "./return-link";
import { tomorrowCopy } from "./tomorrow";
import { useCopy } from "./ui";
import { FamilyStory } from "./family-name";
import { isDemoStory } from "../lib/journey.mjs";
import { storyById, queueFor, familyStories } from "../lib/family-stories";

import { useEffect, useState, useRef } from "react";
import {
  Footprints,
  Play,
  Check,
  LockKeyhole,
  ArrowRight,
  Flower2,
  HeartHandshake,
  AudioLines,
  ChevronRight,
  TreeDeciduous,
  Waves,
  Mic,
  Headphones,
  MessagesSquare,
} from "lucide-react";
import type { Memory } from "../lib/archive";
import { interval, goal, recentWeek, route } from "../lib/walk.mjs";
import type useWalk from "./use-walk";
import chapters from "../lib/amma.json";
import { eligible } from "../lib/evidence.mjs";
import { guides } from "../lib/guides";

import { useSpoken } from "./spoken";
import Lines from "./lines";
import Duet from "./duet";
import { type Family } from "./family";
import ImportSteps from "./step-import";
import Footsteps from "./footsteps";
import Garden from "./garden";
import { Route, Radio, BookOpen } from "lucide-react";
import orientation from "../lib/orientation.json";
import PaceGuide from "./pace-guide";
import WalkingImpact from "./walking-impact";
import Fitness, { useTraining, GoalSheet } from "./fitness";
import { Dashboard, PlanRow, type Panel } from "./dashboard";
import Workout from "./workout";
import Coach from "./coach";
import Seven from "./seven";
import { Resolution, WeeklyReport, useResolution } from "./resolution";
import Reel from "./reel";
import Companion from "./companion";
import { ready } from "./relay";
const info = [
  [
    "The river path",
    "When I was little, I walked to the riverbank with Grandma every day. We picked jasmine on the way.",
    "Where did you walk with Grandma?",
  ],
  [
    "Jasmine in my hair",
    "Grandma made the jasmine into a garland. Only on my birthday would she put it in my hair.",
    "What did Grandma make with the flowers?",
  ],
  [
    "Tea in the rain",
    "One day it started raining. The two of us stood under a big banyan tree and drank hot tea.",
    "Where did you shelter from the rain?",
  ],
];
export const samples: Memory[] = chapters.map((part, i) => ({
  ...part,
  id: "amma" + i,
  created: 0,
  locale: "ta-IN",
  speaker: "Amma",
  title: info[i][0],
  translated: info[i][1],
  question: info[i][2],
}));
export const questions = [
  "Where did she walk as a child?",
  "What did she do with the jasmine?",
  "What did they drink?",
];
const num = (x: number) => x.toLocaleString("en-IN");
type Walk = ReturnType<typeof useWalk>;
export function useSamples(language: string, earned: string[]) {
  const current = queueFor(language);
  const extra = familyStories.filter(
    (s) => s.code !== language && earned.includes(s.id),
  );
  const list: Memory[] = [...current, ...extra].map((s) => ({
    id: s.id,
    locale: s.code + "-IN",
    title: s.title,
    created: 0,
    speaker: s.mom,
    question: s.question,
    translated: s.translated,
    words: s.words,
    transcript: s.words.map((w) => w.text).join(" "),
  }));
  const all = [...list, ...samples];
  const [clips, set] = useState<Record<string, Blob>>({});
  const ids = all.map((m) => m.id).join(",");
  useEffect(() => {
    const ctrl = new AbortController();
    for (const id of ids.split(",")) {
      if (clips[id]) continue;
      void fetch(storyById(id)?.audio || "/" + id + ".wav", {
        signal: ctrl.signal,
      })
        .then(async (res) => {
          if (!res.ok) return;
          const clip = await res.blob();
          if (!ctrl.signal.aborted) set((old) => ({ ...old, [id]: clip }));
        })
        .catch(() => {});
    }
    return () => ctrl.abort();
  }, [ids]);
  return all.map((m) => ({ ...m, clip: clips[m.id] }));
}
export default function Trail({
  workoutPlan,
  onWorkoutHandled,
  screen,
  navigate,
  language,
  check,
  chooseGuide,
  family,
  dailyGoal,
  onGoal,
  tour,
  walk: w,
  voice,
  live,
  covered,
  library,
  ids,
  ask,
  relay,
  begin,
}: {
  workoutPlan: { minutes: number; voice: string } | null;
  onWorkoutHandled: () => void;
  screen: string;
  navigate: (dest: string) => void;
  language: string;
  check: () => void;
  chooseGuide: (code: string) => void;
  family: Family;
  dailyGoal: number;
  onGoal: (goal: number) => void;
  tour: () => void;
  walk: Walk;
  voice: boolean;
  live: boolean;
  covered: boolean;
  library: Memory[];
  ids: string[];
  ask: (m: Memory) => void;
  relay: () => void;
  begin: (lang: string, prompt: string) => void;
}) {
  const ui = useCopy();

  const [journey, explore] = useState(false);
  const [panel, showPanel] = useState<Panel | null>(null);
  const [duration, setDuration] = useState(10);
  const settings = useTraining(w.today, onGoal);
  const { resting, cm, saveGoal } = settings;
  useEffect(() => {
    function openGoal() {
      if (
        location.hash !== "#voice-goal" ||
        screen !== "walk" ||
        !w.today ||
        !settings.plan
      )
        return;
      history.replaceState(
        null,
        "",
        location.pathname + location.search + "#walk",
      );
      settings.edit(true);
    }
    openGoal();
    window.addEventListener("hashchange", openGoal);
    return () => window.removeEventListener("hashchange", openGoal);
  }, [screen, w.today, settings.plan, settings.edit]);
  const resolution = useResolution(w.days, w.today, family.partner, resting);
  function showWorkout(minutes = 10) {
    if (w.demo) w.toggleDemo();
    setDuration(minutes);
    showPanel("workout");
  }
  const [workoutVoice, setWorkoutVoice] = useState("");
  useEffect(() => {
    if (!workoutPlan) return;
    setWorkoutVoice(workoutPlan.voice);
    showWorkout(workoutPlan.minutes);
    onWorkoutHandled();
  }, [workoutPlan]);
  function closePanel() {
    setWorkoutVoice("");
    showPanel(null);
  }
  function openPanel(key: Panel) {
    document
      .querySelectorAll<HTMLMediaElement>("main audio")
      .forEach((a) => a.pause());
    if (key === "workout") showWorkout();
    else showPanel(key);
  }
  const planProps = {
    days: w.days,
    today: w.today,
    goal: dailyGoal,
    resting,
    partner: family.partner,
    onWorkout: () => showWorkout(),
    onClose: closePanel,
  };
  useEffect(() => {
    function visit() {
      const panel = location.hash.slice(1);
      if (
        panel === "coach" ||
        panel === "resolution" ||
        panel === "report" ||
        panel === "workout"
      ) {
        history.replaceState(null, "", location.pathname + location.search);
        showPanel(panel);
      }
    }
    visit();
    window.addEventListener("hashchange", visit);
    return () => window.removeEventListener("hashchange", visit);
  }, []);
  useEffect(() => {
    const go = () => {
      if (location.hash === "#footsteps") {
        explore(true);
        history.replaceState(null, "", location.pathname);
      }
    };
    go();
    window.addEventListener("hashchange", go);
    return () => window.removeEventListener("hashchange", go);
  }, []);
  const { controls, enabled, speak, stop } = useSpoken(
    language,
    covered || !!panel || journey,
  );
  const guide = guides[language],
    prompts = guide.prompts;
  const [pick, select] = useState<number | null>(null);
  const { day, today, days, demo } = w;
  const { steps, unlocked } = day;

  const target = demo ? goal : dailyGoal;
  const paused = resting && !demo;
  const before = useRef(steps);
  useEffect(() => {
    if (
      !demo &&
      !paused &&
      w.active &&
      enabled &&
      before.current < target &&
      steps >= target &&
      target % 500 !== 0
    )
      void speak("goal");
    before.current = steps;
  }, [steps, demo, paused, target, w.active, speak, enabled]);
  const path = route(
    demo ? ids.filter((id) => isDemoStory({ id })) : ids,
    unlocked,
  );
  const latest = Math.max(0, unlocked.length - 1);
  const start = Math.max(0, Math.floor(latest / 3) * 3);
  const current = pick !== null && pick < unlocked.length ? pick : latest;
  const chosen = library.find((m) => m.id === unlocked[current]);
  const week = today ? recentWeek(today) : [];
  const incoming =
    library.find((m) => !ready(m, w.total)) ||
    library.find((m) => m.relayStart !== undefined);
  const [autoplay, setAutoplay] = useState(false);
  const previous = useRef({ demo, latest: unlocked.length });
  const playNow = useRef(false);
  const player = useRef<HTMLAudioElement>(null);
  const storyBox = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const changed =
      previous.current.latest !== unlocked.length ||
      previous.current.demo !== demo;
    const milestone = changed && unlocked.length > 0 && (demo || w.active);
    const unlock = milestone && (demo || autoplay);
    previous.current = { latest: unlocked.length, demo };
    if (changed) stop();
    const a = player.current;
    if (
      !chosen ||
      !a ||
      document.hidden ||
      document.querySelector("dialog[open]")
    )
      return;
    const shouldPlay = unlock || playNow.current;
    playNow.current = false;
    if (demo && shouldPlay)
      storyBox.current?.scrollIntoView({ block: "nearest" });
    const play = () => {
      if (shouldPlay)
        requestAnimationFrame(() => {
          if (
            player.current === a &&
            !document.hidden &&
            !document.querySelector("dialog[open]")
          )
            void a.play().catch(() => {});
        });
    };
    if (milestone && enabled) {
      void speak(
        !paused && unlocked.length * interval === target
          ? "goal"
          : unlocked.length >= 3
            ? "again"
            : String(unlocked.length * interval),
      ).then((ok) => {
        if (ok) play();
      });
    } else play();
  }, [
    demo,
    chosen,
    unlocked.length,
    autoplay,
    w.active,
    current,
    enabled,
    speak,
    stop,
  ]);
  useEffect(() => {
    const onHide = () => {
      if (document.hidden) player.current?.pause();
    };
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, []);
  const activeDays = Object.values(days).filter(
    (d) => d.steps >= interval,
  ).length;
  const weekSteps = week.reduce((sum, k) => sum + (days[k]?.steps || 0), 0);
  const flowers = week.filter((k) => days[k]?.steps >= interval).length;
  const prompt =
    prompts[
      Math.max(0, activeDays - (days[today]?.steps >= interval ? 1 : 0)) % 7
    ];
  useEffect(() => select(null), [unlocked.length, today, demo]);
  const allowed = library.filter(
    (m) => ready(m, w.total) && (!demo || isDemoStory(m)),
  );
  return (
    <>
      {today && settings.editing && (
        <GoalSheet
          days={days}
          today={today}
          goal={dailyGoal}
          saveGoal={saveGoal}
          onClose={() => settings.edit(false)}
        />
      )}
      {today && panel === "workout" && (
        <Workout
          dailyGoal={dailyGoal}
          cm={cm}
          restDay={resting}
          saveGoal={saveGoal}
          saveError={settings.saveError}
          family={family}
          stories={allowed.filter((m) => eligible(m))}
          liveVoice={live}
          agent={voice}
          record={begin}
          walk={w}
          language={workoutVoice || language}
          duration={duration}
          onClose={closePanel}
        />
      )}
      {today && panel === "coach" && (
        <Coach
          days={days}
          today={today}
          goal={dailyGoal}
          resting={resting}
          onGoal={saveGoal}
          onWorkout={showWorkout}
          onClose={closePanel}
        />
      )}
      {today && panel === "resolution" && <Resolution {...planProps} />}
      {today && panel === "report" && <WeeklyReport {...planProps} />}
      <div hidden={screen !== "insights"}>
        <div className="sectionLedger">
          <div className="kicker">
            <Footprints /> {ui("Insights")}
          </div>
          <h1>{ui("Your walking rhythm")}</h1>
          <p>{ui("Build a pace that feels like yours.")}</p>
        </div>
        {screen === "insights" && (
          <PlanRow
            days={days}
            today={today}
            open={openPanel}
            plan={resolution}
            rest={resting}
          />
        )}
        {screen === "insights" && today && (
          <WalkingImpact days={days} today={today} language={language} />
        )}
        <Fitness
          days={days}
          today={today}
          partner={family.partner}
          settings={settings}
          language={language}
          active={w.active}
        />
        <ImportSteps w={w} onListen={() => navigate("childhood")} />
      </div>
      {screen === "garden" && (
        <Garden w={w} stories={allowed} partner={family.partner} ask={ask} />
      )}
      {screen === "walk" && (
        <>
          {!demo && !paused && !w.active && !w.motionIssue && (
            <Comeback key={today} w={w} goal={dailyGoal} library={library} />
          )}
          <Dashboard
            w={w}
            language={language}
            change={chooseGuide}
            goal={target}
            resting={paused}
            cm={cm}
            open={openPanel}
            edit={() => settings.edit(true)}
            tour={tour}
            finish={() => {
              stop();
              player.current?.pause();
              w.pause();
              location.hash = "walk-recap";
            }}
            hear={
              chosen
                ? () => {
                    storyBox.current?.scrollIntoView({ block: "center" });
                    if (player.current?.paused)
                      void player.current.play().catch(() => {});
                  }
                : undefined
            }
          />
          {!demo && today && (
            <FutureReminder walk={w} open={() => navigate("future")} />
          )}
          {!demo && !w.active && !w.loading && today && (
            <PaceGuide
              days={days}
              today={today}
              language={language}
              partner={family.partner}
              settings={settings}
            />
          )}
          {!demo && !w.active && !w.loading && (
            <>
              {steps > 0 && (
                <button className="journeyLink" onClick={openTomorrow}>
                  <HeartHandshake size={19} />
                  {tomorrowCopy(language).title}
                  <ArrowRight size={17} />
                </button>
              )}
              <button
                className="journeyLink futureJump"
                data-open-future=""
                onClick={() => navigate("future")}
              >
                <MailOpen size={19} />
                {futureTitle(language)}
                <ArrowRight size={17} />
              </button>
              <button
                data-open-childhood=""
                className="journeyLink"
                onClick={() => navigate("childhood")}
              >
                <Footprints size={19} />
                {trailWords(language).title}
                <ArrowRight size={17} />
              </button>
              <div className="homeJourney">
                <button
                  className="journeyLink"
                  onClick={() => {
                    location.hash = "beside";
                  }}
                >
                  <HeartHandshake size={19} />
                  {ui("Walk with my family")}
                  <ArrowRight size={17} />
                </button>
                <button
                  className="journeyLink"
                  onClick={() => {
                    location.hash = "stories";
                  }}
                >
                  <Headphones size={19} />
                  {walkWords(language).hear}
                  <ArrowRight size={17} />
                </button>
              </div>
            </>
          )}
          {settings.saveError && (
            <p role="alert">
              {ui("Preferences couldn’t be saved on this device.")}
            </p>
          )}
          {(demo ||
            (w.notice && !w.motionIssue) ||
            w.active ||
            w.storageError) && (
            <div className="walkstatus" role="status">
              {w.storageError
                ? ui("Device storage unavailable. Progress may be lost. ")
                : null}
              {demo
                ? ui(
                    "Demo walk · Steps and sample unlocks disappear when you exit.",
                  )
                : w.active
                  ? w.autoPaused
                    ? ui(
                        "Resting · Moving time resumes when your steps return. Keep this page visible.",
                      )
                    : ui(
                        "Counting motion on this phone. Keep this page visible and the screen on. Tracking pauses in the background.",
                      )
                  : w.motionIssue
                    ? null
                    : ui(w.notice)}
            </div>
          )}
          {w.active && (
            <label className="consent">
              <input
                type="checkbox"
                checked={autoplay}
                onChange={(e) => setAutoplay(e.target.checked)}
              />
              {ui(
                "Play new stories aloud on this page when the browser allows it",
              )}
            </label>
          )}
          {!demo && !w.active && (
            <details className="moreWalks">
              <summary>
                {orientation[language as keyof typeof orientation].more}
              </summary>
              {!w.active && (
                <>
                  <button
                    className="journeyLink"
                    onClick={() => {
                      location.hash = "twenty";
                    }}
                  >
                    <Footprints size={20} />
                    {firstTwentyTitle(language)}
                    <ArrowRight size={17} />
                  </button>
                  <button className="linkrow" onClick={w.toggleDemo}>
                    <Play size={17} /> {guide.demo}
                  </button>
                </>
              )}
              {!demo && !w.active && (
                <>
                  <FamilyStory
                    preview={() => {
                      location.hash = "stories";
                    }}
                  />
                  <div className="verifyMotion">
                    <button onClick={check}>
                      <Footprints size={16} />
                      {ui("Check your phone in 20 steps")}{" "}
                      <ChevronRight size={15} />
                    </button>
                  </div>
                </>
              )}
              {!!today && !w.active && (
                <Seven
                  key={language}
                  days={days}
                  today={today}
                  partner={family.partner}
                  goal={dailyGoal}
                  resting={resting}
                  start={showWorkout}
                  record={begin}
                />
              )}
              <PlanRow
                days={days}
                today={today}
                open={openPanel}
                plan={resolution}
                rest={resting}
              />
              <div className="homePair">
                <button
                  className="pathway"
                  onClick={() => {
                    stop();
                    player.current?.pause();
                    explore(true);
                  }}
                >
                  <span className="pathBadge">
                    <Route size={23} />
                  </span>
                  <span>
                    <small>{ui("STORY WALK · 500 STEPS")}</small>
                    <strong>{ui("Walk in her footsteps")}</strong>
                    <em>{ui("Follow a memory, one landmark at a time.")}</em>
                  </span>
                  <ChevronRight />
                </button>
                <button
                  className="homeTogether"
                  onClick={() => navigate("together")}
                >
                  <span className="pathBadge">
                    <HeartHandshake />
                  </span>
                  <span>
                    <small>{ui("TOGETHER")}</small>
                    <strong>
                      {family.partner
                        ? ui("You & ") + family.partner.name
                        : ui("Walk with family")}
                    </strong>
                    <em>
                      {family.partner
                        ? num(family.partner.steps[6] || 0) +
                          ui(" steps on their side")
                        : ui("Two phones, one shared path.")}
                    </em>
                  </span>
                  <ChevronRight />
                </button>
              </div>
            </details>
          )}
          {journey && (
            <Footsteps
              stories={allowed}
              steps={steps}
              demo={demo}
              active={w.active}
              loading={w.loading}
              notice={w.notice}
              onClose={() => explore(false)}
              onWalk={w.start}
              onPause={w.pause}
            />
          )}
          {live && controls(prompts.indexOf(prompt))}
          {incoming && !demo && (
            <button className="linkrow" onClick={relay}>
              <HeartHandshake />
              {incoming.speaker}
              {ui("’s relay ·")}{" "}
              {ready(incoming, w.total)
                ? ui("Story unlocked — listen")
                : interval +
                  incoming.relayStart! -
                  w.total +
                  ui(" steps left")}{" "}
              <ArrowRight />
            </button>
          )}
          {(!w.active || !!chosen) && (
            <section className="today">
              <div className="trailhead" aria-live="polite">
                <h2 lang={language}>{guide.stories}</h2>
                <span>
                  <Headphones />
                  {unlocked.length} {ui("unlocked")}
                </span>
              </div>
              {chosen && (
                <div ref={storyBox}>
                  <Listen
                    story={chosen}
                    language={language}
                    key={chosen.id + current}
                    player={player}
                    ask={ask}
                  />
                </div>
              )}
              {!w.active && (
                <div className="chapters">
                  {path.slice(start, start + 3).map((id, i) => {
                    const index = i + start,
                      m = library.find((x) => x.id === id),
                      locked = index >= unlocked.length;
                    const Symbol =
                      (
                        {
                          amma0: Waves,
                          amma1: Flower2,
                          amma2: TreeDeciduous,
                        } as Record<string, typeof Waves>
                      )[id] || AudioLines;
                    return (
                      <button
                        key={index}
                        disabled={locked || !m}
                        aria-pressed={!locked && current === index}
                        className={
                          "chapter " + (id.startsWith("amma") ? id : "personal")
                        }
                        onClick={() => {
                          if (index === current && player.current) {
                            storyBox.current?.scrollIntoView({
                              block: "nearest",
                            });
                            void player.current.play().catch(() => {});
                          } else {
                            playNow.current = true;
                            select(index);
                          }
                        }}
                      >
                        <span className="tile">
                          <Symbol size={29} strokeWidth={1.6} />
                        </span>
                        <span>
                          <small>
                            {num((index + 1) * interval)} {ui("steps")}
                          </small>
                          <strong>{m?.title || ui("Story removed")}</strong>
                          <small>
                            {m?.speaker}
                            {isDemoStory({ id }) ? ui(" · AI sample") : ""}
                          </small>
                        </span>
                        {locked ? (
                          <LockKeyhole size={17} />
                        ) : (
                          <Play size={19} fill="currentColor" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
              {!w.active && unlocked.length > 3 && (
                <label>
                  {ui("Revisit a milestone")}
                  <select
                    value={current}
                    onChange={(e) => select(+e.target.value)}
                  >
                    {unlocked.map((id, n) => (
                      <option key={n} value={n}>
                        {num((n + 1) * interval)} steps ·{" "}
                        {library.find((m) => m.id === id)?.title ||
                          "Story removed"}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </section>
          )}
          {!w.active && (
            <div className="quickFoot">
              <button onClick={() => navigate("ask")}>
                <Radio size={18} /> {ui("Ask a story")}
              </button>
              <button onClick={() => navigate("studio")}>
                <BookOpen size={18} /> {ui("Memory studio")}
              </button>
              <button onClick={relay}>
                {ui("Try the relay")} <ArrowRight size={16} />
              </button>
            </div>
          )}
        </>
      )}
      {screen === "studio" && (
        <div className="sectionLedger">
          <div className="kicker">
            <AudioLines />
            {ui("Memory studio")}
          </div>
          <h1>{ui("Keep a little of this week.")}</h1>
          <p>
            {ui(
              "Make a film from your walks, write a letter or choose a challenge for tomorrow.",
            )}
          </p>
        </div>
      )}
      {(screen === "studio" || (screen === "walk" && !w.active)) && (
        <>
          <Companion
            compact={screen === "walk"}
            live={live}
            weekSteps={weekSteps}
            today={today}
            weekly={library.filter(
              (m) =>
                ready(m, w.total) &&
                week.some((k) => days[k]?.unlocked.includes(m.id)),
            )}
            voice={voice}
            language={language}
            total={w.total}
            days={flowers}
            stories={library.filter(
              (m) =>
                ready(m, w.total) &&
                (!isDemoStory(m) || unlocked.includes(m.id)),
            )}
            quiet={() => {
              stop();
              player.current?.pause();
            }}
            record={begin}
          />

          {screen === "studio" && (
            <>
              <Reel
                steps={week.map((k) => days[k]?.steps || 0)}
                today={today}
                language={language}
                stories={library.filter(
                  (m) => !isDemoStory(m) && ready(m, w.total),
                )}
                partner={family.partner}
                quiet={() => {
                  stop();
                  player.current?.pause();
                }}
              />
              <div className="prompt">
                <div>
                  <div className="kicker">
                    {ui("Day")} {prompts.indexOf(prompt) + 1}{" "}
                    {ui("of 7 · Ask your family")}
                  </div>
                  <h2 lang={language}>{prompt}</h2>
                </div>
                <button
                  lang={language}
                  className="ink"
                  onClick={() => begin(language, prompt)}
                >
                  <Mic />
                  {guide.record}
                </button>
              </div>
            </>
          )}
        </>
      )}
      {screen === "walk" && !w.active && (
        <details className="rules">
          <summary>{ui("How walking and story unlocks work")}</summary>
          <p>
            {ui(
              "Allow motion on a phone and keep this page open while you walk. Step counts are estimates from your phone’s movement. Each day starts at local midnight. Your own recordings come first, then the Tamil samples. Once you’ve heard the whole queue, stories repeat. You can always revisit your own recordings in Stories.",
            )}
          </p>
          <p>
            {ui(
              "Demo mode simulates three milestones without motion access. The sample narrator is fictional and AI-generated. Answers always use the original clip. For your own recordings, open Stories to make an optional AI translation.",
            )}
          </p>
        </details>
      )}
    </>
  );
}
function Listen({
  language,
  player,
  story: m,
  ask,
}: {
  player: React.RefObject<HTMLAudioElement | null>;
  story: Memory;
  language: string;
  ask: (m: Memory) => void;
}) {
  const ui = useCopy();

  const bundled = storyById(m.id)?.audio;
  const recording = bundled ? undefined : m.clip;
  useEffect(() => {
    const a = player.current;
    if (!a || m.id.startsWith("amma")) return;
    const src = bundled || (recording ? URL.createObjectURL(recording) : "");
    a.src = src;
    return () => {
      a.pause();
      a.removeAttribute("src");
      if (src.startsWith("blob:")) URL.revokeObjectURL(src);
    };
  }, [m.id, bundled, recording, player]);
  return (
    <div className="listen">
      <div>
        <div className="kicker">
          <Check />
          {ui("Story unlocked")}
        </div>
        <h2>{m.title}</h2>
        {m.id.startsWith("amma") ? (
          <Duet id={m.id} title={m.title} player={player} />
        ) : (
          <audio
            controls
            preload="metadata"
            ref={player}
            aria-label={m.title}
          />
        )}
        {eligible(m) && (
          <button className="text" onClick={() => ask(m)}>
            <MessagesSquare size={19} /> {ui("Ask about this story")}{" "}
            <ChevronRight size={16} />
          </button>
        )}
      </div>
      <div>
        {m.id.startsWith("amma") ? (
          <>
            <Lines id={m.id} player={player} />
            {language !== "en" && language !== "ta" && (
              <p className="nativeCaption" lang={language}>
                {guides[language].captions[Number(m.id.slice(-1))]}
              </p>
            )}
          </>
        ) : (
          <>
            <b>
              {m.speaker}{" "}
              {isDemoStory(m) ? ui(" · AI sample") : ui("· Original recording")}
            </b>
            <p lang={m.locale === "mixed" ? "ta" : m.locale.split("-")[0]}>
              {m.transcript}
            </p>
            {m.locale !== "en-IN" && <p lang="en">{m.translated}</p>}
          </>
        )}
      </div>
    </div>
  );
}
