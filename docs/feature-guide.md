# Walk with Amma · Feature guide

This guide covers the 4K film and the earlier walking, coaching and storytelling features. See the [current overview](../README.md) for the new starting screen, 20-step practice walk, next-day replies, optional translation and reproducible tests.

**Hit the Gym · Sarvam Year-End Hackathon 2026**

**Amma walks at sunrise. I walk at dusk. We still walk together.**

Amma pauses at 175 of her 350 steps and leaves a voice note. I hear her at 750 of my 1,500 steps. We can walk hours apart and finish together, each at our own pace.

[Open Walk with Amma](https://walk-with-amma.vercel.app/) · [Watch Meet Me Halfway in 4K](https://walk-with-amma.vercel.app/judge) · [Explore the 11-product architecture](https://walk-with-amma.vercel.app/judge#how-it-works) · [Run locally](#run-locally)

[![Play Meet Me Halfway, a 96-second film about walking together at different times of day](../public/halfway.jpg)](https://walk-with-amma.vercel.app/judge)

### Meet Me Halfway · 1 min 36 sec

[Watch with chapters](https://walk-with-amma.vercel.app/judge) · [Stream in 4K](https://walk-with-amma.vercel.app/halfway-4k.mp4) · [Smaller HD stream](https://walk-with-amma.vercel.app/halfway-hd.mp4) · [Download the original 4K master and captions](https://github.com/barathviswamvm/EchoRoots/releases/tag/meet-me-halfway-4k)

| Jump to | What to look for |
| --- | --- |
| [0:11](https://walk-with-amma.vercel.app/halfway-hd.mp4#t=11) | Hear the halfway sample in one tap. Then set a solo goal, try the screen-off timer and follow a Tamil warm-up. |
| [0:38](https://walk-with-amma.vercel.app/halfway-hd.mp4#t=38) | Pair two walkers with different goals. The note stays locked at 749 and plays at 750 with autoplay enabled. |
| [0:57](https://walk-with-amma.vercel.app/halfway-hd.mp4#t=57) | See the separate 500-steps-each story. Ask two questions in English and hear the matching passages of the original Hindi recording. |
| [1:19](https://walk-with-amma.vercel.app/halfway-hd.mp4#t=79) | Plan five walks, two rest days and a Sunday letter. |

The film uses real app screens, fictional voices and simulated steps. See the [continuous two-browser test](https://walk-with-amma.vercel.app/judge#proof) for the actual unlock and the [source passages](../docs/three-questions.json) for the answers. Outdoor accuracy and long-term use still need field testing.

### Your first walk

1. On the [welcome screen](https://walk-with-amma.vercel.app/#welcome), tap **Try the halfway point** to hear a fictional sample in your language. No phone pairing or microphone permission is needed. The separate **500 steps** mode opens a story once both walkers have completed 500 steps each.
2. Choose **Walk on my own → Start walking** for a solo step count. **More ways to walk** holds plans, challenges and story walks. For two people, choose **Walk with my family**. Try the sample before sending a private invitation.
3. Tap **Show me how** to watch a short, silent screen recording of the current page with localized instructions. Close it with × or Done. Nine guides in each of 11 languages use simulated steps and fictional data. They do not award progress or send invitations.
4. **My profile** shows the past seven days and lets you set a device-local nickname and a daily step goal. Language changes apply immediately. Pairing has a separate nickname and consent step.

### Try it on iPhone

Open [Walk with Amma](https://walk-with-amma.vercel.app/) in Safari. Tap **Share → Add to Home Screen**, enable **Open as Web App** if shown, then tap **Add**. Launch from the icon before pairing so your family link and local progress stay in the same browser context.

- [Try the 60-second tour](https://walk-with-amma.vercel.app/#minute) with simulated steps. Explore the family chapter to compare the two unlock rules.
- [Try the halfway point](https://walk-with-amma.vercel.app/#beside) with sample goals of 350 and 1,500 steps. A note at step 175 reaches the other walker at 750.
- [Check your phone](https://walk-with-amma.vercel.app/#check) by allowing motion, counting 20 steps yourself and comparing the result. Keep the app visible and the screen awake. The iPhone web app needs a connection and does not read Apple Health or count steps in the background.
- To put your phone away, choose **Screen-off timer → Start walking**. Return to the same browser or Home Screen app and tap the timer, then **Finish**. The timer subtracts a locally saved start time from the current clock. Breaks count, and changing your system clock affects the result. The timer adds no steps, moving minutes or story unlocks.

<p align="center">
<img src="../docs/intro-hi.jpg" width="23%" alt="Hindi onboarding with a morning park walk">
<img src="../docs/family-workout.jpg" width="23%" alt="The family note unlocks at 750 out of 1,500 steps">
<img src="../docs/pocket-emulator.png" width="23%" alt="Android emulator after a screen-off motion test">
<img src="../docs/family-week-bn.png" width="23%" alt="A sample week with two individual targets">
</p>

## Try it in one minute

| Time | What to do |
| --- | --- |
| 0–15 seconds | Open [Family workout](https://walk-with-amma.vercel.app/#workout), select **Preview in 30s**, then check **Hear a sample halfway**. The two progress bars show independent goals. |
| 15–30 seconds | Listen for the fictional voice. The coach yields to the recording. No steps are added to your day. |
| 30–45 seconds | Choose **Seven days together** on the summary. Explore a [fictional week](https://walk-with-amma.vercel.app/#family-week-demo) and tap a recovery day. |
| 45–60 seconds | Open [the multilingual checks](https://walk-with-amma.vercel.app/accuracy). Pick a language and listen to the whole recording, then the exact excerpt. Inspect the missing-detail question too. |

[Earlier 90-second workout](../public/family-workout.mp4) · [Workout captions](../public/family-workout.vtt) · [Continuous paired capture](https://walk-with-amma.vercel.app/judge#proof) · [11-product architecture](../docs/walking-architecture.md) · [Earlier film](../public/beside.mp4)

## What the new release demonstrates

- **[One guided walk](../app/family-workout.tsx)** keeps workout time, cadence, both daily goals and encrypted notes together. Pair in Together, then start a guided workout. Pause somewhere safe, record up to five seconds, review and send. The recipient opts in to automatic playback. Playback closes voice search and stops spoken cues. A reply stays on the paused screen until sent or discarded.
- **[Pocket walk for Android 14+](../android)** counted 16 synthetic accelerometer pulses while an emulator was asleep. [Review the count](https://walk-with-amma.vercel.app/#pocket) before importing. Browser coaching and notes still require the open screen. [Test APK](https://walk-with-amma.vercel.app/walk-pocket.apk) · [Emulator capture](../docs/pocket-emulator.png).
- **[Two-browser test](../public/paired-check.mp4)** uses synthetic motion, a fictional Hindi clip and local test storage. Both views were captured continuously, with the received audio synchronized to the playback event. Step 749 stayed locked and 750 played. [Field check](https://walk-with-amma.vercel.app/#field) now shows signed error relative to a manual count. Outdoor accuracy and retention remain unverified.
- **[Voice search](../docs/answer-benchmark.md)** indexes the exact timed transcripts of 33 sample stories to avoid repeat translation. Live playback still requires Prism verification. Search has a 12-second browser timeout and a retry message.
- **[Multilingual evidence](https://walk-with-amma.vercel.app/accuracy)** separates the prior release’s live question results from local sample preservation. The same 11 mixed-language questions improved from 8 to 11 exact matches on the [public replay](../docs/answer-checks/after.json). Median text-search time fell from 1.562 s to 0.850 s. All 66 prepared excerpts matched their source audio. This does not measure microphone recognition across accents.
- **[Seven days together](../docs/family-week.md)** requires both walkers to opt in. Each chooses a target. Five walk days and two planned recovery days support different abilities. Last week’s comparison stays local. Sample results use fictional activity.

## What makes the walks work

- **[Walk Beside Me](../docs/walk-beside-me.md)** uses a private invitation, two different daily goals and a fraction of each walk. The sender records while stopped, reviews the note and can choose tomorrow. The receiver can opt into playback on the open walking screen. The four most recent encrypted messages per sender are available for up to 48 hours while paired. The separate classic mode still requires 500 steps each.
- **[Talk as you walk](../docs/walk-talk.md)** can pause a workout, ease the brisk interval, report remaining minutes or search an eligible saved recording. With consent, a spoken follow-up uses the preceding answer for context. The coach has its own synthetic voice. Family answers play from the original WAV. Short private milestone notes stay outside search.
- **[A week for two](https://walk-with-amma.vercel.app/#week)** uses recent walking days and each walker’s limit to suggest targets locally. Pick a starting story. Two optional Cowork runs each get two fictional story IDs and an active-day count. They supply observations and questions. The phone keeps the step targets, assigns recovery days and can save the schedule. Start today’s guided walk from its card. After the target, record an answer. The Sunday Letter opens separately for a reviewed weekly reflection.
- **[Two-phone check](../docs/field-test.md)** records pairing, tracking and first incoming playback times on the device. Compare manual and recorded steps, download a report without names or audio and check for activity the next day. Browser checks are complete. Real family field results are pending.

## Show the evidence

The paired browser test kept the note locked at **749** and played the received audio at **750**. Each walker reached 100% at a different count. [See the paired test](../docs/field-test.md).

We also sent three English questions to live search against the complete fictional Hindi bicycle story. Prism verified the first two passages. The third request returned no match. View the [recorded requests and results](../docs/three-questions.json).

| Question | Source result |
| --- | --- |
| Where did the narrator learn to ride a bike? | 0.061–2.379 s · In the field |
| When did he let go? | 2.740–5.065 s · When she laughed |
| What colour was the bike? | Detail absent. No invented recording. |

[Architecture and data flow](../docs/walking-architecture.md) · [Voice and privacy](../docs/walk-talk.md) · [Live agent evidence](https://walk-with-amma.vercel.app/cowork) · [15-second Hindi recording](https://walk-with-amma.vercel.app/checkpoint2.mp4)

## One family, three reasons to go out

Select a language on Today. The name changes too, from **माँ के साथ चलें** to **आईसोबत चालूया** or **அம்மாவுடன் நடப்போம்**. Use the pencil by the family name to choose a nickname saved on this device. Each of 11 languages has three distinct fictional stories, each with two recorded questions and time-aligned answers. A walk unlocks the stories at 500, 1,000 and 1,500 steps. A personal story takes priority. Previewing the library leaves real step counts unchanged.

- [Hindi](https://walk-with-amma.vercel.app/?lang=hi#stories) takes you from a first bicycle to a cricket match and the sound of a kulfi cart.
- [Tamil](https://walk-with-amma.vercel.app/?lang=ta#stories) starts with a bus ride, then a school race and a shared breakfast.
- [Marathi](https://walk-with-amma.vercel.app/?lang=mr#stories) starts with the first rain, then a lunchbox and a red bicycle.

**Try the live Cowork agent.** In [Stories from home](https://walk-with-amma.vercel.app/?lang=en#stories), choose two stories, tap **Plan a walk**, and decide whether to **Pin to Today**. The server sends the selected language, published fictional text and cue choices to Sarvam. After 500 new steps, record your response. [How the agent works](../docs/walking-architecture.md#one-walking-challenge-traced) · [Implementation](../lib/walking-agent.mjs) · [Server route](../app/api/cowork/route.ts)

<p align="center"><img src="../docs/hindi-playback.jpg" alt="Listen to the second part of a Hindi story" width="48%"> <img src="../docs/cowork-measured.jpg" alt="The measured response for a live Cowork walk" width="42%"></p>

The [recorded agent result](../docs/cowork-agent-run.json) shows one 2.79-second run on the walking deployment. The two selected English stories generated a suggestion to look for a flash of yellow. Latency and wording vary. The [60-second film](../public/judge.mp4) includes this result, with [English captions](../public/judge.vtt).

## A minute with Amma

[Open the walkthrough](https://walk-with-amma.vercel.app/#minute) in a browser. If your browser blocks audio, tap the speaker once. Pause, scrub or jump between the five chapters. The [walkthrough](../app/minute.tsx) uses bundled Bulbul cues, simulated activity and fictional voices. It needs no account, microphone, motion permission or live API calls. It leaves your daily total alone.

In the [Hindi walkthrough](https://walk-with-amma.vercel.app/?lang=hi#minute), jump to the voice chapter. The first question asks who taught the narrator to ride a bicycle. The follow-up asks when he let go. Compare the highlighted words with the two time ranges on the waveform. Choose **Explore** to pause and change stories. The separate [Tamil relay preview](https://walk-with-amma.vercel.app/#experience) demonstrates English questions over a Tamil recording.

| Time | Try this |
| --- | --- |
| 0–12 s | Choose 5, 10 or 15 minutes. Switch the coach to hear the opening cue in another language. |
| 12–22 s | Watch each walker reach 500 steps on their own schedule. Both walks unlock the story. |
| 22–39 s | Hear a question in the chosen language and its follow-up. The follow-up selects another part of the sample. Follow the highlighted source words as the sample audio plays. |
| 39–49 s | Compare the sample weeks. Steps rose from 5,710 to 8,780 and active days from five to six. |
| 49–60 s | Choose **Plan a walk** to try the live agent or **Try a workout** to set up a real walk. |

<p align="center">
<img src="../docs/today-ta.jpg" width="23%" alt="Today in Tamil with step goal, moving time and training">
<img src="../docs/minute-te.jpg" width="23%" alt="Telugu warm-up in the guided walkthrough">
<img src="../docs/answer-minute.png" width="23%" alt="The jasmine follow-up and its exact Tamil excerpt">
<img src="../docs/cowork-run.png" width="23%" alt="Two fictional memories selected for the saved Cowork example">
</p>

[தமிழ்](https://walk-with-amma.vercel.app/?lang=ta#minute) · [हिन्दी](https://walk-with-amma.vercel.app/?lang=hi#minute) · [తెలుగు](https://walk-with-amma.vercel.app/?lang=te#minute) · [ಕನ್ನಡ](https://walk-with-amma.vercel.app/?lang=kn#minute) · [മലയാളം](https://walk-with-amma.vercel.app/?lang=ml#minute) · [मराठी](https://walk-with-amma.vercel.app/?lang=mr#minute) · [বাংলা](https://walk-with-amma.vercel.app/?lang=bn#minute) · [ગુજરાતી](https://walk-with-amma.vercel.app/?lang=gu#minute) · [ਪੰਜਾਬੀ](https://walk-with-amma.vercel.app/?lang=pa#minute) · [ଓଡ଼ିଆ](https://walk-with-amma.vercel.app/?lang=or#minute) · [English](https://walk-with-amma.vercel.app/?lang=en#minute)

## Try a workout in 30 seconds

1. On Today, choose **Guided workout**, select a language and tap **Preview in 30s**. Hear the warm-up, brisk walk, midpoint check and cool-down. Preview steps stay out of your goals, reports, family totals and story unlocks.
2. Open [My AI coach](https://walk-with-amma.vercel.app/#coach). Choose an effort and time. Compare the local suggestion with **Personalize with Sarvam**. Review the reason, then decide whether to apply the goal or go straight to a workout.
3. Open the [weekly report](https://walk-with-amma.vercel.app/#report) and select **Sample week**. Tap the bars to compare weekdays. Export a labelled PNG without changing your own history.
4. For a real walk, open the app on a phone. Pick **Start workout** for a timed session or **Start walking** for a free walk. Allow motion and keep the screen visible. Follow the voice cues and stop before using the controls.

<p>
<img src="../docs/newHome.jpg" width="23%" alt="Today with the daily dial, distance, moving time and cadence">
<img src="../docs/advice.jpg" width="23%" alt="A coach suggestion from five sample walk days">
<img src="../docs/guided.jpg" width="23%" alt="Timed brisk walking with Tamil cues in the accelerated preview">
<img src="../docs/trends.jpg" width="23%" alt="Step comparison across two sample weeks">
</p>

The screenshots use simulated activity. The coach example replays a measured Sarvam response for that history. The film includes actual Tamil workout prompts from Bulbul. The family voices in this demo are fictional.

## How the training works

- **Today** shows a goal dial, estimated distance, moving time and average measured cadence. Tap the pencil to edit the daily goal. Adjust step length or take a rest day in Insights. One local history powers the dashboard, reports, calendar and story rewards.
- **Guided workouts** run for 5, 10 or 15 minutes. A fifth of the session warms up, three fifths are brisk and the last fifth cools down. The timer waits for a walking rhythm. After about five seconds of stillness, timing pauses until motion resumes. Hiding the page pauses the workout and requires a manual resume. The end screen separates workout steps from earlier steps.
- **Voice coaching** supports the same eleven languages as the walking guide. The [midpoint check](../lib/workout.mjs) compares measured cadence with the warm-up on the device. The [voice endpoint](../app/api/workout/route.ts) accepts only a language and a predefined cue ID from the app. Bulbul speaks the matching phrase. If unavailable, the app tries an installed local voice and keeps captions visible. Mute for captions alone.
- **Goal setting** uses the previous seven complete local days. With fewer than three active days, the suggestion stays at 500 steps or below. The [coach](../app/api/coach/route.ts) receives the current goal, active-day count, rounded median if available, effort and time only when you request it. Sarvam 105B chooses between [bounded targets and fixed habit tips](../lib/coach.mjs). Only **Build up** can increase your goal, by at most 5%. A chosen goal persists until you change it. A rest day suspends recommendations. Use the suggestions as a habit aid. They do not provide medical guidance.
- **Weekly report** compares the last seven days including today against the preceding seven. The report counts untracked days as zero and leaves unsupported timing fields blank. Changes in step length affect distance estimates for both weeks. The PNG is made locally and excludes your partner’s data.

### [30-day family resolution](https://walk-with-amma.vercel.app/#resolution)

Choose 250, 500 or 1,000 steps to start. Each week adds 10% of the starting target. The 500-step path goes from 500 to 550, 600, 650 and finally 700 on the last two days. The plan has 22 walk days and 8 recovery days. Inspect a date to see its target, or take another rest day in Insights. Clearing the calendar preserves daily activity.

Pair via **Together**, then choose the same start date and starting level on both phones. Each phone manages its own calendar. When both walkers reach that day's target, the calendar earns a heart. Sync at least weekly to capture shared days. The calendar keeps successful dates linked to the current pair without archiving the other walker's step totals. The plan, personal goal and 500-step story reward have separate thresholds.

<p>
<img src="../docs/month.jpg" width="26%" alt="Five levels from 500 to 700 steps">
<img src="../docs/day1.jpg" width="26%" alt="Day one completed with rest days marked on the calendar">
<img src="../docs/setup.jpg" width="26%" alt="Workout duration, phases and spoken language selection">
</p>

## Walk in her footsteps

[Open the illustrated walk](https://walk-with-amma.vercel.app/#footsteps) and tap **Try a preview → Play preview**. On a phone, choose **My walk → Start walking** for motion tracking. Keep the page visible and stop before interacting. The preview uses fictional samples and contributes zero steps.

The original Tamil preview takes you through a temple street at 100 steps, past a river at 250, and into a jasmine garden at 400. At 500, listen to Amma’s original clip. Pick **Tea in the rain** for a different route. Illustrations interpret the memory and do not reconstruct real places. The source audio stays unchanged.

<p>
<img src="../docs/walk-jasmine.jpg" width="23%" alt="Jasmine at 400 steps on the illustrated walk">
<img src="../docs/meeting.jpg" width="23%" alt="Two walkers meet under the banyan tree">
<img src="../docs/ammaTA.jpg" width="23%" alt="The three controls of Amma mode in Tamil">
<img src="../docs/garden.jpg" width="23%" alt="Garden after 32 active days of simulated sensor data">
</p>

**Try your own memory.** Record a short story with permission. Save it and select it in the walk. [Local text matching](../lib/journey.mjs) chooses three scenes. **Personalize with Sarvam** asks for permission to use the selected story’s text. With permission, [Sarvam 105B](../app/api/journey/route.ts) selects three distinct landmarks from nine illustrated motifs and writes short prompts. Repeated stops are replaced locally. Narrative claims fall back to built-in prompts. Invalid results leave the local version in place. All walks use the same daily steps. A received recording must unlock before it becomes available here.

## What keeps the family walking

| Destination | What to try |
| --- | --- |
| [Together](https://walk-with-amma.vercel.app/#together) | For the classic challenge, select **500 steps**. Pair the phones and select **Join live sync** on both. The two walkers move toward a banyan tree. Record a five-second cheer and review it before sending. At 500 steps each, download a postcard. |
| [Family marathon](https://walk-with-amma.vercel.app/#together) | Start a private virtual 42.195 km route along the Coromandel Coast. Invite up to seven other people, one private invitation at a time. Only steps contributed since joining count. The route assumes 0.70 m per step for everyone and uses no GPS. |
| [Amma mode](https://walk-with-amma.vercel.app/#amma) | Choose any of the eleven interface languages. Hear the guide, walk, record or listen with large controls. Caption manually or opt into Saaras. To invite a parent, expand **Invite someone in Amma mode** in the pairing dialog and share the selected language link privately, for example via WhatsApp. |
| [Ask](https://walk-with-amma.vercel.app/#ask) | Ask across up to 20 eligible recordings. After a verified miss, review the question and choose **Send question**. The paired walker can record a reply, then share it with permission. Only the latest question is shared. Clear it in Together. |
| [Garden](https://walk-with-amma.vercel.app/#garden) | A flower remembers a day. Tap it to replay a story. Growth milestones come at 1, 3, 7, 14, 30 and 100 days reaching 500 steps. Days off never erase progress. **Preview growth** does not change history. |
| [Insights](https://walk-with-amma.vercel.app/#insights) | Review moving time, cadence, distance, weekly changes and a suggested challenge. Adjust your step length. Spoken summaries use available local voices. Five seconds of stillness pauses moving time. A new walking rhythm resumes it while the page stays visible. |
| [Memory studio](https://walk-with-amma.vercel.app/#studio) | Turn one or two voice notes into a vertical film. Your week’s flowers grow into a garden. Illustrated scenes follow the first story, then a handwritten question closes the film. The sample offers 11 caption languages. Personal clips use their saved captions or available translation. |

<p>
<img src="../docs/marathon.jpg" width="23%" alt="Coastal virtual marathon on two profiles">
<img src="../docs/incoming.jpg" width="23%" alt="Question received by the paired walker">
<img src="../docs/insights.jpg" width="23%" alt="Movement and step estimates from a simulated walk">
<img src="../docs/reel.jpg" width="23%" alt="On-device voice film with captions">
</p>

**Tracking limits.** Browser motion pauses on screen lock or tab changes. The [Android companion](../android) can count independently or read a Health Connect total. Confirm the higher count in Insights. Browser cadence and moving time use measured intervals only. Imported totals are user-controlled estimates.

## Two ways to try it

**One phone, 30 seconds.** Open the shorter [story preview](https://walk-with-amma.vercel.app/#experience) from **Experience the walk** in the footer. Watch both walkers unlock a memory, hear the Tamil source and try the follow-up. This guided preview plays recorded results with fictional voices and simulated steps. No mic, motion permission or API credit is needed.

**Check your phone first.** Open the [20-step check](https://walk-with-amma.vercel.app/#check) over HTTPS. Stand still, allow motion and wait for a reading. Tap **Start check**. Count 20 steps yourself, stop somewhere safe and tap **Finish check**. Enter what you counted, even if you stopped early. Compare the two numbers and the percentage difference. Repeat with a different phone position if needed. The [check](../lib/device-check.mjs) uses the workout detector, stops any ongoing tracking and discards its count when closed. It never awards steps, modifies the detector or uploads your readings.

**Two phones, one real walk.** Use two separate browser profiles with storage enabled. Open [Today](https://walk-with-amma.vercel.app) on the first phone.

1. Choose **Together → Walk with family**. Enter a nickname, review what will be shared and create a private invite. The other walker can scan the QR or open the link privately within 15 minutes.
2. Compare the six characters by phone or in person. Only approve if they match. Check for both nicknames. Each device shares its chosen goal and up to seven daily step totals, starting with the day it joined.
3. On each phone, tap **Start walking**, grant motion access and keep the page visible. Walk at different times if you like. After 500 steps, the sender can save a recording, select it in the family panel and give separate permission to send it.
4. The other phone picks it up when the app is open. Tap **Sync now** to check. Open received notes in **Relay**. Today’s steps already count toward the 500 needed to listen. Record a reply for the next walk.

<p>
<img src="../docs/pair.jpg" width="23%" alt="A private walk with two linked phones at 500 steps each">
<img src="../docs/activity.jpg" width="23%" alt="Seven day step chart and five jasmine flowers">
<img src="../docs/proof.jpg" width="23%" alt="Tamil source passage and measured times for the two search operations">
<img src="../docs/reel.jpg" width="23%" alt="Captioned family video ready to download">
</p>

Screens from two test profiles with simulated motion, a sample week and an actual Sarvam search. The 500-step unlock is a walking commitment. Browser storage and sensor input are under the walker’s control.

## Give the next walk a reason

- **Five walks in seven days.** Open **Insights** and tap a bar to inspect a day. Each day you walk 500 steps earns a flower. When paired, both walkers need to reach 500 that day. Keep five flowers in a rolling week. Each device uses its local calendar.
- **Set your pace.** Edit the default 1,500-step target or take a rest day until midnight. After three active days in the last seven complete days, try the suggested goal based on your median, rounded to 50. Personal goals and the story unlock are independent.
- **Keep a voice.** Open **Memories → Studio → Make a family reel**. Try the sample, or use **My week** to select one or two unlocked recordings with permission. The device creates a vertical video (about 18 seconds for the sample) with captions and original audio. Download MP4 or WebM depending on the browser. Review it before sharing. The app never posts it automatically.
- **See what ran.** Expand **How this worked** where available. Some calls overlap. Voice Agents shows session setup and Content Studio shows the browser’s wait for the job. The live Cowork route returns its elapsed time in the `X-Walk-Operations` response header. Sunday Letter uses a manual handoff.

## Amma’s Sunday Letter

[Open the sample letter](https://walk-with-amma.vercel.app/#sunday) to read the [actual Cowork response](../lib/sample-letter.json) to a [fictional week](../lib/sample-week.json). Download the keepsake to read offline or print it. Choose **Pin to Today** to look for jasmine. After 500 new steps, the question becomes a recording prompt. The demo counter cannot complete it.

| Choose memories | Bring the reply back | Read and pin |
| --- | --- | --- |
| ![Review the fictional week](../docs/week.jpg) | ![Paste a Cowork reply and preview](../docs/import.jpg) | ![The generated keepsake](../docs/sunday.jpg) |

**View Cowork run** shows the two excerpts, the exact request, the saved JSON reply and the app’s validation. Toggle 499 and 500 steps to see what unlocks. **Download example (JSON)** saves the reproducible [sample packet](../lib/letter-proof.mjs). The preview cannot unlock a real challenge.

### Reproduce the Cowork run

1. Unzip the [skill](../public/amma-sunday-letter.zip). In [Cowork Skills](https://indus.sarvam.ai/indus/skills), select **New skill → Upload** and choose [SKILL.md](../cowork/amma-sunday-letter/SKILL.md). This setup is per workspace.
2. In the sample, select **Try the sample in Cowork**. Or select **Create my letter** for the last seven days, choose one of eleven languages and optionally add up to two short memories. You can edit the excerpts before copying.
3. Review the exact request. **Copy request → Open Cowork**. Paste it into a new chat and send. If Cowork offers the skill, select **Use → Continue**. Return to the same tab and paste the JSON reply into **Cowork reply → Preview letter**. The sample button works with the linked response above even without a Cowork account.
4. Review the AI’s wording. A personal letter can replace the single saved copy on this browser. A pin replaces the current challenge. An offline download is a separate, unencrypted HTML file.

The Sunday Letter uses a Cowork skill that you run in your own workspace. The [exporter](../lib/sunday.mjs) includes only date, step and flower totals, language and selected words. Only use excerpts you may share. The clipboard and Cowork chat can retain copies. The app validates the date, schema and size of returned text, renders it as text and supplies the totals itself. The [live walking agent](../cowork/README.md#try-the-live-walking-agent) runs separately on fictional stories.

## Hear the same walk in two languages

Open the [solo relay](https://walk-with-amma.vercel.app/#relay) and take both halves of the walk. No login, motion permission or microphone is required for this preview.

1. Tap **Walk Amma’s 500 steps**, then **Walk my 500 steps**. These steps are simulated. The Tamil story starts first.
2. Tap **Play both**. Listen for *mallippū* in Tamil, then jasmine in the English dub. Tap the second sentence to replay it in either language. The waveform is measured from that track.
3. Choose **Ask about the river path**. Ask where Amma walked as a child, then “What did she pick on the way?” The answer comes from seconds 6.47–8.71 of the original Tamil file, even if you were listening in English.

![Walk with Amma, showing the daily step goal and the family relay](../docs/today.jpg)

| Tamil and English together | Dubbing permission | A personal story in Hindi |
| --- | --- | --- |
| ![Switch tracks or replay one sentence](../docs/duet.jpg) | ![Choose another language and confirm permission](../docs/permission.jpg) | ![The original and a separate Hindi dub of the fictional sample](../docs/dubbed.jpg) |

### Make your own listening track

Save a single-language voice story of 1–25 seconds. Open it in **Memories → Stories → Hear in another language**. Choose one of the ten other supported languages and confirm the speaker's permission. This sends the recording and language settings to [Sarvam Content Studio](https://docs.sarvam.ai/creative/api/dubbing/overview). Sarvam may retain audio. Dubbing uses the Ishita preset with voice cloning explicitly disabled. Translations can contain errors.

While it processes, you can close the story and reopen it in the same tab to resume checking. Reloading before completion loses the session ticket. A completed track stays in IndexedDB until replaced or removed. The original alone is used for word timing, answers and relay audio. Mixed and manual-only languages are excluded.

The English versions of [The river path](../public/amma0-en.wav), [Jasmine in my hair](../public/amma1-en.wav) and [Tea in the rain](../public/amma2-en.wav) were generated through this API in advance. They play without a new job or credit charge. Story captions are reviewed translations of the source, so the dub may phrase them differently. To regenerate the peaks and mono WAVs from new stereo exports, run `node build-tools/sample-tracks.mjs /path/to/exports` with files named `amma0-en.wav` through `amma2-en.wav`.

## From a letter to a walk

Open **Memories → Studio** to try these three tools. These are live in the app. The film shows all three in the same family story.

1. **Talk to Mira** from a quiet place. Try “I heard an old bicycle bell outside my office today.” Mira is an AI conversation partner who asks a follow-up. Pausing after “Amma” can trigger an early reply, so try speaking in one sentence. End the chat, then choose **Record in my own voice** to make a separate note. This is a one-minute browser conversation. No phone number is involved. Live audio goes to Sarvam, which may retain audio and transcripts. Keep private details out of the rehearsal.
2. **Read a letter → Try Amma’s sample letter → Read page**. Look for the bicycle bell by the tea stall. Review and correct the words, then read them aloud or make a challenge. With your own page, crop out addresses first. Only **Read page** uploads the resized JPEG to Sarvam. The sample uses a handwriting font. Check real handwriting carefully.
3. **Make a challenge** from a letter, an unlocked story or a local example. The app sends the reviewed excerpt, guide language and number of active days this week to Sarvam. **Pin to Today** saves the prompt on this device. Walk 500 new steps to open **Record a reflection**. The demo counter cannot unlock it.

| Voice rehearsal | Sample page | Walking challenge |
| --- | --- | --- |
| ![Mira in a browser voice session](../docs/mira.jpg) | ![Fictional family letter ready to read](../docs/letter.jpg) | ![AI-generated observation prompt and reflection question](../docs/challenge.jpg) |

## Watch the family’s week

| Time | What to look for |
| --- | --- |
| [0:05](https://walk-with-amma.vercel.app/demo.mp4?v=walk5#t=5) | See the shared banyan tree and a family marathon with two walkers. |
| [0:08](https://walk-with-amma.vercel.app/demo.mp4?v=walk5#t=8) | Today’s steps, a Sarvam coach recommendation and a ten-minute plan. |
| [0:15](https://walk-with-amma.vercel.app/demo.mp4?v=walk5#t=15) | A Tamil-speaking workout, from warm-up to cool-down. |
| [0:30](https://walk-with-amma.vercel.app/demo.mp4?v=walk5#t=30) | Weekly comparison and a family challenge with recovery days. |
| [0:36](https://walk-with-amma.vercel.app/demo.mp4?v=walk5#t=36) | Bulbul reads the walking guide in Hindi. The two walkers each take 500 simulated steps to unlock the note. |
| [0:48](https://walk-with-amma.vercel.app/demo.mp4?v=walk5#t=48) | Saaras transcribes a spoken English question. Prism checks the answer. Listen for 0.48–5.14 seconds of the Tamil source. |
| [0:57](https://walk-with-amma.vercel.app/demo.mp4?v=walk5#t=57) | Without another tap, Sarvam 105B uses the previous question to understand “And what did she pick on the way?” The app plays 6.47–8.71 seconds of [the same recording](../public/amma0.wav). |
| [1:04](https://walk-with-amma.vercel.app/demo.mp4?v=walk5#t=64) | Content Studio plays the jasmine line in English. Voice Agents lets the daughter rehearse with Mira. |
| [1:18](https://walk-with-amma.vercel.app/demo.mp4?v=walk5#t=78) | Dictate creates an editable diary entry. She reviews Mayura’s Tamil translation before saving. |
| [1:29](https://walk-with-amma.vercel.app/demo.mp4?v=walk5#t=89) | Document AI reads a page. Token Factory turns the selected words into a sensory walking game. |
| [1:40](https://walk-with-amma.vercel.app/demo.mp4?v=walk5#t=100) | Cowork turns the selected memories into a letter. Pin the challenge to bring a question on the next walk. |
| [1:49](https://walk-with-amma.vercel.app/demo.mp4?v=walk5#t=109) | Visit the garden and watch an excerpt from the downloadable family reel. |
| [1:58](https://walk-with-amma.vercel.app/demo.mp4?v=walk5#t=118) | Switch from Hindi on Today to a Telugu warm-up. |
| [2:05](https://walk-with-amma.vercel.app/demo.mp4?v=walk5#t=125) | Compare phone motion with your own count. |
| [2:09](https://walk-with-amma.vercel.app/demo.mp4?v=walk5#t=129) | Inspect the saved Cowork example and scan the QR code for the walkthrough. |

[English captions](../public/demo.vtt). The film uses edited screen captures of the live app, the built-in solo relay and prerecorded English microphone input. We shortened the waits. Sound generated the fictional family voices and instrumental score. Bulbul speaks the Tamil workout cues and Hindi guide. The opening workout sequence uses an accelerated preview and recorded responses from the staged build. Both answers come from the original demo file. In the reply, the automatic translation and suggested question treated jasmine as a name. We corrected those fields in the app before saving.

## Ask your own follow-up

1. Open **Today → Try the relay** and take both halves of the solo demo. You’ll hear a Tamil story about a walk to the river. The narrator is fictional and AI-generated.
2. Choose **Ask about the river path**, then **Start conversation**. Ask “Where did she walk as a child?” After the recording plays, ask “What did she pick on the way?” Listen for the two different passages. Say “stop” to release the microphone. Typed questions also work.
3. Go to **Today**. In the demo, tap **+500 steps** for the next voice note. **Exit demo** returns to your actual step count. Simulated steps never advance your history, jasmine chain or a received family walk.

## Take a walk in your language

Choose Tamil, Hindi, Telugu, Kannada, Malayalam, Marathi, Bengali, Gujarati, Punjabi, Odia or English. The same set works for the walking guide, the microphone and timed recordings. There is also a mixed Tamil–English recording option. The [language picker](../app/ui.tsx) on Today changes the interface, family name, three sample stories, Amma mode and default walking cues together. It remembers your choice on this device. The workout coach can speak a different language. A private Amma mode invitation can also specify the recipient’s language. Earned stories and family recordings keep their original audio when you switch languages.

The app loads one [interface dictionary](../lib/ui) at a time. Sarvam 105B helped translate the interface during development. Translations have not had a native-speaker review in every language. Some secondary messages, exports and service names can appear in English. The story recording, user text and exact Cowork payloads keep their original wording. The walkthrough uses a fictional sample and questions for the selected language.

1. **Listen to the guide.** On Today, select हिन्दी in the landscape. Tap **Voice cues** to hear the introduction, then try the demo for a spoken milestone. **Hear today’s question** reads one of seven conversation starters. The app uses [local text](../lib/guides.ts) and sends only predefined cue text to Bulbul. Family recordings always play in the speaker’s own voice.
2. **Make a diary entry.** Choose **Record**, enter a speaker name, select the recording language and confirm permission. Tap **Dictate a walk**. A pause ends capture and submits the clip automatically, up to 20 seconds. Alternatively upload a recording and choose **Make a diary note**. Check the separate diary text and transcript. Edit the diary freely. Editing the timed transcript removes word alignment. Translate and save on this device.
3. **Ask across languages.** Open your saved story and choose **Ask about this story**. Select the microphone language independently or type a question. For a recording saying “हर 500 कदम पर परिवार की एक कहानी सुनें”, try “How many steps?” or “कितने कदम?” Listen to the Hindi excerpt and compare it with the highlighted words in the full recording. Asking about an unstated price should return no clip.

| Spoken guide | Editable diary | Original excerpt |
| --- | --- | --- |
| ![Walking instructions in Hindi](../docs/guide-hi.jpg) | ![Dictate draft alongside the timed transcript](../docs/diary-hi.jpg) | ![Prism-checked answer in the original Hindi audio](../docs/answer-hi.jpg) |

These screenshots use the synthetic Hindi guide as test input. The [video](https://walk-with-amma.vercel.app/demo.mp4?v=walk5) follows a mother and daughter in Madurai and Chennai.

## Walk with a file instead of pairing

On an HTTPS phone browser, tap **Start walking**, grant motion access and keep the page visible. A cadence filter estimates steps from accelerometer readings. Each 500 steps reveals a recording. The first 500 also add a jasmine flower to the seven-day view and advance a cycle of prompts to ask your family. The default daily goal is 1,500 steps. The next day starts at local midnight. Personal notes take priority and the queue repeats after the last story.

Use **Record** to add a voice note up to 25 seconds. Review the transcript, translation and question before saving. Once you have 500 steps today, open **Together → Relay** and choose a recording you have permission to share. Share or download the file and send it privately with your app link. On another device, open **Relay → Receive a walk** and choose the file. Only steps taken after import count toward the recipient’s half. Open the unlocked story to add a reply. A reply is a new voice note and can travel back as its own relay.

### What stays on the device

- **Live walking** uses foreground checks about every five seconds while active on Together. The latest encrypted cheer in each direction expires within 24 hours. Questions travel in the encrypted paired profile and remain until replaced, cleared or the pairing ends. A dismissal only hides the question locally.
- **Marathon** uses an independent 30-day group and a separate shared secret. Other participants see your nickname and contribution. Open Together to sync. Leaving removes your contribution. The host can close the group. An invitation lasts 15 minutes and can be redeemed once. Shared totals cannot be independently verified.
- **Journeys and video** run on the device except for explicitly selected text processing. Anyone receiving a video can keep it. Record or export only with permission.

- **Private pairing** uses a single-use invitation. Its link fragment carries the shared secret, so treat the link and QR like a password. The app clears the fragment when opening it. Credentials remain in the browser. [Web Crypto](../lib/pair-client.mjs) encrypts the profile and selected note with AES-GCM before sync. [The pairing service](../lib/pair-server.mjs) keeps token digests, pairing status, expiry and encrypted data in private Vercel Blob. It can see request metadata, sizes and timing. Processing a recording through Sarvam is a separate choice.
- **Classic relay delivery** checks roughly every 20 seconds in the foreground. Each walker can have one pending note. The receiving phone stores it locally before acknowledging delivery. The service removes acknowledged envelopes. Pairing expires after 30 days. Disconnect ends access for both phones and requests removal of pending notes. Stored objects also have expiry rules. Already delivered copies remain on each device. Disconnect before clearing browser data.

- Saved recordings and their text live in IndexedDB. Step totals and earned story IDs live in local storage. Clearing site data removes them. Browser profiles and deployments have separate storage.
- No GPS or account is required. Sensor samples stay on this device. Spoken milestones use a fixed set of phrases. The screen wake lock is best effort. Changing tabs or locking the screen pauses the counter.
- The private diary field is excluded from exports. The matching recording and transcript are shared when you send a relay. A relay is a readable JSON file with one audio clip, the speaker label, title, text, word timings and a question. These exported files are unencrypted and work without pairing. Import files only from trusted people. Someone who opens the raw file can access its contents. Deleting a story locally cannot revoke a copy.
- Motion readings depend on phone placement and browser support. This prototype is a habit tracker. Simulated motion tests do not establish accuracy against a physical pedometer.

## How the eleven Sarvam products work

| Service | Role |
| --- | --- |
| Cowork | A [live Managed Agent](../lib/walking-agent.mjs) creates a challenge from a pair of fictional stories via [the server](../app/api/cowork/route.ts). The separate [Sunday Letter skill](../cowork/amma-sunday-letter/SKILL.md) returns a reflection, question and sensory prompt. [The app](../app/sunday.tsx) renders a downloadable keepsake and starts a 500-step challenge. Separately, the [read-only MCP connector](../cowork/README.md) exposes `compare_walk_weeks` and `prepare_sunday_walk` for supplied inputs. It does not access accounts or write walks and requires separate registration. |
| Saaras v4 | [Transcribes](../app/api/transcribe/route.ts) recordings and spoken questions, with word times for excerpt playback. |
| Mayura v1 | Translates Indian-language stories and candidate passages into English. English stories are translated into the chosen non-English home language, defaulting to Tamil when the home language is English. |
| Sarvam 105B | [Picks a bounded walking target](../app/api/coach/route.ts). [Suggests titles and questions](../app/api/story/route.ts), plots illustrated story walks, resolves follow-ups and selects a candidate sentence from multiple choices. |
| Bulbul v4 Flash | [Coaches each workout phase](../app/api/workout/route.ts). [Speaks preset cues and questions](../app/api/guide/route.ts) using a voice selected for the guide language. |
| Sarvam Prism | [Checks each candidate](../lib/sarvam.mjs) with the Decisions API before playback. A single sentence goes straight to verification with its translation. |
| Dictate | [Cleans a short voice note](../app/api/dictate/route.ts) for a private, editable diary while Saaras separately preserves word timing. |
| Content Studio | [Opt-in player](../app/translation.tsx) → [server job endpoint](../app/api/dub/route.ts) → [create, upload, start, poll and downmix](../lib/studio.mjs). The [bilingual player](../app/duet.tsx) includes English dubs for the three original Tamil stories. |
| Voice Agents | [Mira](../app/mira.tsx) connects through a [server-side session route](../app/api/mira/%5B...path%5D/route.ts). [Session cleanup](../lib/session.mjs) releases the mic and connection on exit. |
| Document AI | [Reads a page](../app/api/letter/route.ts) in printed, handwritten or mixed mode and returns up to 1,200 characters for review. |
| Token Factory | [Generates a prompt](../app/api/challenge/route.ts) with Gemma 4. The [server validates the output](../lib/inspiration.mjs) and the [browser tracks the walk](../app/companion.tsx). |

The browser cuts the excerpt from [original PCM samples](../lib/evidence.mjs). No family member’s voice is cloned. The mic mutes during conversational playback. Search sends the question, selected speaker labels, word sequences and up to four recent answered turns for inference. Spoken questions also go to transcription. Diary mode sends the audio to Dictate and Saaras. Other languages can be recorded and manually captioned.

Prism must return a valid yes probability of at least 0.65. This is a conservative product setting, not an accuracy guarantee. Translation, word boundaries and relevance can be imperfect. Use full playback to check a passage. A rejected answer plays no excerpt. If verification fails, the app reports the error. For exact matches of a bundled demo script, the authored captions accompany the source words during search.

The [33 stories](../lib/family-stories.ts) and their [recorded questions](../public/family) use fictional Bulbul voices and Saaras word timings. Playback uses bundled files. The [15-second Hindi example](../public/checkpoint2.mp4) shows two prepared passages from one recording. The [live search](../app/ask.tsx) accepts your own questions and uses the services above.

The three legacy Tamil WAVs use a fictional Tamil voice created with Sound. Their word timings come from Saaras. The English sample captions are authored from the script. [Illustration and prompt](../docs/walk-art.md). A separate [test fixture](../public/flight.wav) comes from [Google FLEURS](https://huggingface.co/datasets/google/fleurs), Tamil India dev recording 10232827384701487425, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), converted to mono 16 kHz PCM16.

## Verification

Run `npm test` for automated checks, including [walkthrough timing and answer boundaries](../tests/minute.test.mjs), [phone comparison and motion loss](../tests/device-check.test.mjs), [language coverage](../tests/localizer.test.mjs), [Cowork replay](../tests/letter-proof.test.mjs), [workout phases and pace cues](../tests/workout.test.mjs), [goal safeguards](../tests/coach.test.mjs), [calendar and report calculations](../tests/resolution.test.mjs), [pair approval, delivery and expiry](../tests/pair.test.mjs), [weekly activity](../tests/fitness.test.mjs), [tour playback](../tests/tour.test.mjs) and [reel composition](../tests/reel.test.mjs). The [Content Studio suite](../tests/studio.test.mjs) covers permission, invalid audio, job errors, partial exports, ticket expiry, private playback and the 25-second size limit. Tests use fixtures and simulated services to avoid spending credits.

For a live check, use the fictional [Tamil story](../public/amma0.wav) under Record, save it with Tamil as the source and create a Hindi listening track. Reopen the story, play both tracks separately, then remove the translation. Confirm the Tamil recording is still playable. Live jobs consume credits. The app limits new dubbing attempts to three per IP per ten minutes on each warm server instance. This is a best-effort limit.

## Run locally

Use Node 22 and npm. Copy `.env.example` to `.env.local` for a fresh checkout and set `SARVAM_API_KEY` on the server to enable live processing. Without a key, demo playback, walking, manual notes and file relays still work. The samples are precomputed. A normal build spends no speech credits.

To enable **Plan a walk** in your own workspace, follow the [Managed Agent setup](../cowork/README.md#workspace-owner-setup). A workspace owner with Managed Agents access runs `node build-tools/setup-cowork.mjs` once with `SARVAM_API_KEY` in the process environment.

```sh
npm ci
npm test
npm run typecheck
npm run build
npm start
```

For a disposable two-browser test, start with `LOCAL_PAIR_TEST=1 npm start`. Use two separate profiles on the same localhost origin. This in-memory store resets on restart and is disabled on Vercel. For persistent pairing attach a private Vercel Blob store to the walking project and keep `BLOB_READ_WRITE_TOKEN` server-side. The [route](../app/api/pair/route.ts) uses conditional writes and expiring records. Without a store, use a file relay.

For an end-to-end exercise, create an invite in one browser profile and join it in a second profile. Check that the invite cannot be reused. Compare the codes, approve the connection and share a voice note. Confirm that an unopened note stays locked through demo mode. Test disconnect from both sides.

Use [localhost](http://localhost:3000) for desktop tests and HTTPS for mobile motion and microphone access. For Mira, create a separate Indus Voice Agents web agent, enable English, Tamil and Hindi, and publish a version. Ask the agent to help rehearse a family voice note by asking one short follow-up about a sensory detail. Configure your own public embed IDs and version in [lib/mira.mjs](../lib/mira.mjs) and set `SARVAM_VOICE_KEY` on the server. The browser gets a signed session URL. The [build loader](../build-tools/voice-privacy.cjs) removes SDK diagnostics that print that URL. The hosted app uses separate production-only secrets. No production credential is present in this branch. The API has best-effort per-instance limits. Use shared quotas before a larger rollout.

The [original EchoRoots journal](https://echoroots-eight.vercel.app) remains available separately. Its source is preserved on [main](https://github.com/barathviswamvm/EchoRoots/tree/main). The default branch for this hackathon project is walk-with-amma.
