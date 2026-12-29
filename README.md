# Walk with Amma

**Hit the Gym · Sarvam Year-End Hackathon 2026**

**Walk with Amma helps families keep a walking routine when they live apart.** Amma walks at sunrise. I walk after work. She leaves me a voice note at 175 of her 350 steps. I hear it at 750 of my 1,500. We meet halfway, even when we walk hours apart.

[Try the walk](https://walk-with-amma.vercel.app/#welcome) · [Watch or tap along · 1:56](https://walk-with-amma.vercel.app/demo) · [4K video](https://walk-with-amma.vercel.app/final-walk-4k.mp4) · [Interactive tour](https://walk-with-amma.vercel.app/judge#minute) · [Run locally](#run-locally)

[![Meet me halfway. Two walkers in different cities at sunrise and dusk.](public/meet-me-halfway.jpg)](https://walk-with-amma.vercel.app/demo)

## One walk in 60 seconds

No account, microphone or motion permission needed for the [interactive example](https://walk-with-amma.vercel.app/judge#minute).

1. **Meet halfway.** Pick a language, turn up the sound and tap **+1**. At 750, hear a fictional voice. In [Tamil](https://walk-with-amma.vercel.app/judge?lang=ta#minute), follow the words and the English caption.
2. **Ask about the memory.** Go to scene 2. Choose a prepared question to hear the source passage in a longer story. These passages are pre-indexed. [Translate a sample live](https://walk-with-amma.vercel.app/?lang=en#conversation) to see Sarvam process new input.
3. **See what followed.** Playback started at 750. Anu stopped at 990. That’s 240 steps after playback. [Change the goals yourself](https://walk-with-amma.vercel.app/judge#checks) and time a real audio start in your browser.
4. **Ask tomorrow’s question.** Choose a prompt to preview it in a second language. Only the paired experience sends a message.
5. **Walk a week together.** [Explore seven days](https://walk-with-amma.vercel.app/#family-week-demo), including two rest days. [Make a private 30-second film](https://walk-with-amma.vercel.app/#family-report-demo) from an example week.

The [film](https://walk-with-amma.vercel.app/demo) plays straight through or pauses for seven guided taps. Walks, microphone input and family stories are simulated. The Sarvam responses are recorded and waiting times are shortened.

| Time | Try it in the film |
| --- | --- |
| [00:11](https://walk-with-amma.vercel.app/final-walk.mp4#t=10.5) | Hear Saaras transcribe a Tamil goal and Bulbul confirm 1,000 steps. |
| [00:25](https://walk-with-amma.vercel.app/final-walk.mp4#t=24.75) | Compare three of 11 workout languages and ease the pace for a minute. |
| [00:36](https://walk-with-amma.vercel.app/final-walk.mp4#t=35.5) | Follow a note between two browsers with different goals. Anu calls her mum outside the app. |
| [00:59](https://walk-with-amma.vercel.app/final-walk.mp4#t=58.75) | Review a Mayura translation, then tap a word to replay the source audio. The Hindi draft uses a masculine verb for Amma. |
| [01:11](https://walk-with-amma.vercel.app/final-walk.mp4#t=70.75) | Ask in English. Sarvam 105B finds a Hindi passage and Prism checks it before the app plays the original 2.32 seconds. |
| [01:24](https://walk-with-amma.vercel.app/final-walk.mp4#t=83.5) | Watch Sarvam Cowork turn two stories into a 500-step challenge. |
| [01:34](https://walk-with-amma.vercel.app/final-walk.mp4#t=94.25) | Compare steps after playback and explore an example week with two rest days. |

The film combines original animation with app recordings. Anu’s English narration was generated with [ElevenLabs](https://elevenlabs.io/). The family voices are fictional. Steps and microphone input are simulated. The weekly results are examples. Personal paired notes are limited to five seconds. Story library recordings and sample excerpts can be longer.

## A real walk

- **Solo or paired.** Start a walk, or privately invite someone and compare codes. Each person sets their own goal. To avoid confusing a family message with a story reward, the first experience teaches one rule, percentage of goal. The separate library uses 500-step milestones.
- **Choose a pace.** A guided session includes warm-up, brisk walking and cool-down. After two eligible days, the coach can compare your rhythm with the median of recent measured days. Choose up to a minute at an easier pace. Pausing freezes the interval. The app never infers a medical condition.
- **Keep the original voice.** Stop safely, pause, record and review a short note. Optional captions require per-clip permission before processing. Review the AI translation or remove it. The listener gets the original voice and can reply with the languages reversed.
- **Use larger controls.** [Amma mode](https://walk-with-amma.vercel.app/#amma) puts walk, record and listen first. A picture is optional and lasts for that visit. Sensor step tracking requires a visible browser page. The screen-off timer only records time.
- **Measure carefully.** The first incoming playback that day sets the reference step. Replays do not reset it. A later walk that day can add steps. Timing alone cannot establish what motivated them. Weekly comparisons need matching observations. A missing day is not recorded as zero.

## Architecture and Sarvam

![From a 350-step walk through encrypted delivery to a 1,500-step walk, with optional caption processing](public/architecture.svg)

| Product | What it does |
| --- | --- |
| Saaras | Transcribes consented drafts and supplies word timing for saved memories |
| Mayura | Translates a transcript for the other walker |
| Sarvam 105B | Checks language and resolves follow-up questions against a transcript |
| Bulbul | Voices cues, optional recaps and fictional samples |
| Sarvam Prism | Checks relevance before playing an answer from a saved recording |
| Dictate | Turns a spoken diary entry into editable text |
| Voice Agents | Runs a separate live conversation with Mira to rehearse a message |
| Cowork | A Managed Agent turns two fictional stories into a walking challenge |
| Document AI | Reads a selected page of a family letter for review |
| Token Factory | Runs Gemma 4 to suggest a challenge from a reviewed excerpt |
| Content Studio | Creates a separate optional dub while retaining the source recording |

[Interactive data paths](https://walk-with-amma.vercel.app/judge#how-it-works) · [Technical design](docs/walking-architecture.md) · [Release checks](docs/release-checks.md) · [Privacy and expiry](docs/walk-beside-me.md)

The weekly video is rendered locally in a supported browser. It can include an explicitly selected and approved personal excerpt. Rendering it does not upload the film or request a new voice. Real phone trials and independent native-language review remain pending.

### A different memory in each language

Explore [33 complete fictional stories](https://walk-with-amma.vercel.app/#stories). The English bakery countdown, a [Bengali train ride](https://walk-with-amma.vercel.app/?lang=bn#stories), a [Tamil school race](https://walk-with-amma.vercel.app/?lang=ta#stories) and a [Punjabi embroidery lesson](https://walk-with-amma.vercel.app/?lang=pa#stories) each have their own cast and setting. Select a question to jump to the exact passage, or tap a caption to listen from there.

The [audio inventory](docs/chapter-audit.md) lists durations and answer times. Full recordings run 80–97 seconds. Short samples remain in the walkthrough and practice routes. Independent native-speaker review and physical two-phone trials are pending.

## Where to find things

The five main destinations stay in place. Three now have a second row of tabs in all 11 interface languages. Each link opens one task and supports browser Back and Forward.

| Main tab | What to open |
| --- | --- |
| Together | [Pair](https://walk-with-amma.vercel.app/#together) for a two-person walk, [Group](https://walk-with-amma.vercel.app/#generations) for a family challenge or [Files](https://walk-with-amma.vercel.app/#relay) for a story relay |
| Memories | [Stories](https://walk-with-amma.vercel.app/#journal) to record, [Ask](https://walk-with-amma.vercel.app/#ask) to search a recording, [Translate](https://walk-with-amma.vercel.app/#conversation) to reply in another language or [Studio](https://walk-with-amma.vercel.app/#studio) for letters and reels |
| Insights | [Week](https://walk-with-amma.vercel.app/#insights) for daily totals, [Goals](https://walk-with-amma.vercel.app/#goals) to edit your target or rest, [Compare](https://walk-with-amma.vercel.app/#impact) for the walking experiment or [Import](https://walk-with-amma.vercel.app/#pocket) to review a phone step file |

## One walk, from start to finish

- **Choose how to start.** [Make it mine](https://walk-with-amma.vercel.app/#personal) lets you choose a family name, hear a sample and put your usual way of walking first. The preference stays on this device. Only a deliberate tap starts tracking or opens pairing.
- **Keep walking when motion is blocked.** Try again after granting access, walk with a timer or practise 20 steps. Browser tracking needs a visible page. The timer can track elapsed time with the screen locked. It never adds steps.
- **Set a goal in your own words.** In [the Tamil workout](https://walk-with-amma.vercel.app/?lang=ta#workout), try the example or speak a short goal. Listen for 500 steps and step 250. Check the number or type a correction before starting. The example opens a separate 30-second preview.
- **See what matters on the move.** The active walk brings pause, finish, the voice coach and the next story within reach. A family note follows your percentage. A story in the step library unlocks every 500 steps.
- **Plan the next walk.** [Amma Knows My Routine](https://walk-with-amma.vercel.app/?lang=hi#routine) can remember the time of day and effort in this browser for 14 days. Try the example first. Enabling this is optional. Clearing the routine keeps your step log.

## Leave a message for yourself

Record up to 20 seconds, listen back and choose tomorrow, a week from now or another date within a year. Set a step goal for this note. On or after that date, walking halfway in a single day makes the recording available. A goal of 351 unlocks at 176. Use phone motion and keep the browser visible. Rest days, step-file imports and previews cannot unlock a real note.

One recording stays in this browser. You can delete it. Clearing site data removes it too. If you opt into a spoken goal, Sarvam processes a **separate** recording. Review the number before saving. Your personal message stays on your device.

## Walk at different times

[Walk with someone](https://walk-with-amma.vercel.app/#beside) and compare pairing codes privately. The companion moves as the other walker's progress syncs. Enable in-app alerts for halfway and finish milestones. After playback, the listener can choose to tell their partner that a note played today and can withdraw that status on the next sync. No automatic read receipt.

[Your weekly report](https://walk-with-amma.vercel.app/#family-report) shows shared goal days and a daily chart for a paired family week. When observed, it also counts steps after the first incoming playback. An installed voice can read the summary. Choose a question about next week to discuss together. Save a PNG containing goal counts. It omits names, recordings and the step history.

## A workout that can pause

Turn on **Outdoor mode** in a [guided workout](https://walk-with-amma.vercel.app/#workout). Large controls, high contrast and optional phase vibrations on supported devices keep the timer easy to follow. With Talk as you walk, try “Amma, inniku konjam tired ah irukken. Let’s do 500 steps.” A recognized fatigue request pauses the session. Review the proposed 500-step goal and the halfway mark at 250. A preview never saves it. [Speech checks and limits](docs/goal-checks.md#combining-languages)

## Walk Through My Childhood

[Watch the three-stop film](https://walk-with-amma.vercel.app/childhood.mp4)

[Try the three stops](https://walk-with-amma.vercel.app/#childhood) with sound on. Walk past a bakery in [English](https://walk-with-amma.vercel.app/?lang=en#childhood), play street cricket in [Hindi](https://walk-with-amma.vercel.app/?lang=hi#childhood) or visit a market in [Tamil](https://walk-with-amma.vercel.app/?lang=ta#childhood). Each of the 11 languages has its own illustrated stories. The preview uses fictional recordings and leaves your steps unchanged.

For your own route, choose a saved recording with word timings. A passage opens at the start, another halfway and the last at your goal. Tap to hear the original audio. Short recordings get fewer stops. The app can choose the passages locally. If you opt in, Sarvam 105B selects from numbered transcript excerpts. Only the text goes to that service. The player cuts the clips on your device and skips private paired messages.

[Try a guided workout](https://walk-with-amma.vercel.app/#workout) and tap **I’m tired today**. Rest, switch the remaining brisk intervals to easy walking or listen to encouragement before you decide whether to resume.

## Three generations, one lighthouse

[Try the three-person walk](https://walk-with-amma.vercel.app/#generations) in any of 11 languages. Grandma has a 350-step goal, Amma has 700 and you have 1,500. Finish the simulated Friday walk to light the lighthouse. Nothing from the example is saved.

For a real walk, open **Together → Group** and invite family to a private marathon. Joining the weekly challenge is a separate choice. Each day, the group averages the fraction each participant has walked toward their own goal. Rest days sit out and each contribution stops at 100%. Five full days of progress by Sunday light the beacon. Open Together to sync. A weekly recap can be read aloud using a voice installed on the device.

[Read the goal checks](docs/goal-checks.md) for the halfway calculation and repeatable speech tests. One English request was transcribed as “seven hundred and fifty” but interpreted as 575. We now parse standard English step counts locally. All three synthetic requests combining fatigue and a goal returned 500 on the repeat run.

## Can a familiar voice help me finish a walk?

[Try the last step](https://walk-with-amma.vercel.app/judge#minute) in any of 11 languages. Tap **+1**. At 750, the original sample plays. No account, microphone or motion access needed. The walkthrough uses fictional voices and simulated counts.

[See a seven-day example](https://walk-with-amma.vercel.app/?experiment=example#impact). In this fictional week, the walker finished on three of three days with a family note and one of three without. The seventh day had no eligible walk. Start your own week to see your numbers. The app waits for seven complete days and at least three in each group before drawing a comparison.

[Compare your walks](https://walk-with-amma.vercel.app/#impact) groups the last 28 complete local days that reached halfway by whether an incoming family note played before the finish. See goals met, steps after playback and next-day walks. It waits for three days in each group. The example is separate from your activity. This comparison can show a pattern but cannot tell you what caused it. [Counting rules and limitations](docs/walking-impact.md)

## Try it now

| Start here | What to do |
| --- | --- |
| [The First 20 Steps](https://walk-with-amma.vercel.app/#twenty) | Turn on sound. Walk with the phone or simulate 20 steps. Hear a fictional family voice at step 10. Practice leaves your daily count unchanged. |
| [Set a goal by voice](https://walk-with-amma.vercel.app/?lang=ta#voice-goal) | Say “இன்று ஆயிரம் அடிகள் நடக்க வேண்டும்” or try the example. Saaras transcribes a spoken goal. Hear Bulbul confirm 1,000 steps and halfway at 500. Edit or save explicitly. |
| [Walk on my own](https://walk-with-amma.vercel.app/#walk) | Pick a goal or follow a [guided workout](https://walk-with-amma.vercel.app/#workout). Keep the page visible for step counting. On iPhone the screen-off timer tracks time only. |
| [Tomorrow’s Question](https://walk-with-amma.vercel.app/#tomorrow) | Try the preview alone, or pair with someone and compare codes. Pick a question. Your partner can pause, record up to five seconds, review and send. Hear the reply halfway through your next day’s walk. |
| [Two languages, one walk](https://walk-with-amma.vercel.app/#conversation) | Translate a sample live, tap a transcript word to hear the original and swap languages to reply. Watch the three service timings. |

After a walk, pause and open **Your walk, in words**. Preview the recap and opt in to hear it. The coach suggests a next goal from seven days of walks, recorded rest days, gaps and your effort choice. It explains why the target changed. A partner counts as active only when their synced steps show it.

**Our own goals** uses each walker’s progress. The separate **500 steps** story needs 500 steps from each person. After two full days away, an optional shorter target based on recent walks helps you restart without changing your goal.

## One family, two languages

Each walker can choose English, Tamil, Hindi, Telugu, Kannada, Malayalam, Bengali, Marathi, Gujarati, Punjabi or Odia. Choose one of three prompts and the other person sees it in their language. A custom question stays in your own words.

Paired clips are encrypted on the device before relay. When a sender requests a caption, the app first sends the draft to Saaras and the transcript to Mayura and 105B. No translation is requested by default. The relay makes up to four notes per sender available for up to 48 hours. The listening browser handles step eligibility. [How pairing and deletion work](docs/walk-beside-me.md)

For an optional standalone translation on one device, open **Two languages, one walk**. Use a fictional sample or give permission to process a recording. Saaras transcribes it, Mayura translates it and Sarvam 105B checks the wording against the transcript and suggests a follow-up. Review the text against the original. Paired notes never enter this flow automatically.

## Verify the build

- [Watch a paired unlock](https://walk-with-amma.vercel.app/judge#proof) or [repeat the next-day test](docs/field-test.md#a-next-day-reply-across-two-languages). Two isolated browser profiles used simulated motion, date and microphone input. In three [browser runs](docs/field-test.md#three-simulated-pairs), the reply stayed locked one step before halfway and played at 50/100, 75/150 and 100/200 with autoplay enabled. Each recording matched its original preview.
- [Compare two phone reports locally](https://walk-with-amma.vercel.app/#field). Compare the expected step with the first step when playback actually began. A [three-pair worksheet](docs/field-test.md#three-pair-summary) combines six completed reports locally. Choose **Preview** to see an illustrative report with a delayed note. The example cannot be exported. Physical accuracy and next-day participation still need volunteer tests.
- [Import today’s steps](https://walk-with-amma.vercel.app/#pocket) from the [Android companion](android/) or the [iPhone development project](ios/README.md). Review the count and keep the higher total. The iPhone version needs Xcode and device testing. It is not distributed through the App Store or TestFlight.
- [One More Step · earlier film](https://walk-with-amma.vercel.app/one-more-step.mp4) · [Architecture](docs/walking-architecture.md) · [Next-day demo](https://walk-with-amma.vercel.app/judge#tomorrow) · [Inspect the answer benchmark](docs/answer-benchmark.md), [trace all eleven Sarvam integrations](docs/feature-guide.md#how-the-eleven-sarvam-products-work) or [review the Cowork runs](https://walk-with-amma.vercel.app/cowork).

## Run locally

Use Node 22. For a fresh checkout, copy `.env.example` to `.env.local` and set `SARVAM_API_KEY` for live services. Practice and sample playback work without a key.

```sh
npm ci
npm test
npm run typecheck
npm run build
LOCAL_PAIR_TEST=1 npm start
```

Local pairing resets on restart and is disabled on Vercel. Production pairing needs private Vercel Blob storage. Keep all secrets server-side. See [Voice Agents and storage setup](docs/feature-guide.md#run-locally), [Cowork setup](cowork/README.md#workspace-owner-setup) and the [full feature guide](docs/feature-guide.md).

The original [EchoRoots journal](https://echoroots-eight.vercel.app) remains separate on [main](https://github.com/barathviswamvm/EchoRoots/tree/main).
