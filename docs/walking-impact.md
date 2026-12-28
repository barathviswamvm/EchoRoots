# Does Amma make me walk more?

[Open Insights](https://walk-with-amma.vercel.app/#impact) · [Explore a fictional example](https://walk-with-amma.vercel.app/judge#minute) · [Run the two-browser check](field-test.md)

The comparison asks whether you reached your own goal more often on days a family note played. Both groups have to reach halfway. Otherwise the comparison would unfairly put every early stop in the group without a halfway message.

## How to read the result

The unit is a local calendar day on this device. Two short walks on the same day add up to one observation. The app looks back over 28 full days, leaving today out. It shows counts while each group builds up to three days. Three is a display threshold, not a statistical test.

| Measure | Rule |
| --- | --- |
| Eligible day | The phone recorded motion from the start of the day’s step count. The total reached at least half of the goal saved at the first step, rounded up. Goal edits later in the day do not change this benchmark. |
| With a note | During tracking, the incoming family player started audio before the daily goal was reached. The first such event records the step. In the other group no qualifying playback was observed. |
| Completion | Days reaching the stored goal divided by eligible days in that group. |
| After playback | Average additional steps that day, including later walks. Replays leave the first step unchanged. |
| Return | Days followed by another recorded motion day, divided by days whose following day has ended. A return can be shorter than halfway. |

Practice, the standalone walkthrough, timer-only sessions, imported days and old totals without a saved target are excluded. Tracking on a declared rest day does not create an observation. No family audio, names or message IDs are stored in the comparison. The step history lives in browser storage. Clearing it removes the record. The optional two-phone check can export the first playback step and timings separately.

**Limits.** A playback event cannot prove a listener heard the clip. Missing data, different goals, walk length, phone placement, availability of a note and who chooses to play it can all influence the groups. A note may arrive well after halfway. No comparison here establishes causation or a clinical benefit. The film and the Example tab use a separate fixture with ten eligible days. No volunteer completion or retention rate has been measured.

## Reproduce the journey

1. [Start in Tamil](https://walk-with-amma.vercel.app/?lang=ta#voice-goal). The microphone sends just the spoken command. Saaras transcribes it. A bounded parser handles explicit counts. Sarvam 105B can interpret harder number phrases. A number must be between 50 and 50,000. Bulbul reads the proposed count and halfway step. Correct it or cancel, then explicitly save when ready.
2. [Walk with a partner](https://walk-with-amma.vercel.app/#beside). Approve pairing and use a short fictional clip. In the browser test an English prompt appears in Hindi, the reviewed WAV stays locked through day one and playback starts on the next day at 50 of 100. The test checks the received bytes and the step recorded in two independent parts of the app.
3. [Pause a walk](https://walk-with-amma.vercel.app/#walk) to see the proposed next target and a written recap. Recent activity, effort and known rest days guide the target locally. Only after consent does the recap endpoint receive the language, total, goal, estimated distance, whether both walked and proposed next target. It builds a fixed sentence for Bulbul. It never receives the family recording.
4. Open Insights after the next local midnight. Switch between your device and the labeled example. Existing historical totals are never assigned inferred playback events.

## Evidence for this release

- [Motion and playback tests](../tests/walking-impact.test.mjs), [coach](../tests/pace-guide.test.mjs), [voice goals](../tests/voice-goal.test.mjs) and the [two-profile test](../build-tools/tomorrow-pair.cjs).
- The Tamil production check used a synthetic microphone. Saaras returned 1,000 steps, Bulbul confirmed halfway at 500, and browser storage changed only after Save. In Hindi, Bulbul spoke a sample recap of 375 steps, a 500-step goal, about 263 metres and an easier 280-step suggestion. These are examples of successful requests.
- [Counting code](../lib/walking-impact.mjs) · [Goal interpretation](../lib/voice-goal-server.mjs) · [Coaching rules](../lib/pace-guide.mjs) · [Field protocol](field-test.md#physical-pilot-protocol)

## An optional seven-day comparison

The start control saves a local start date. If today already has steps, the comparison starts tomorrow. Each date closes at local midnight. A request for a note counts only if incoming audio actually starts before the goal. A day with no eligible motion or a walk below halfway contributes to neither group. Coaching prompts can suggest a solo day or a family day. They never disable incoming audio.

The seven days use the same grouping rules as the longer history. The comparison needs at least three days in each group. The last day has no next-day observation in this window. Stopping the comparison clears the start date and leaves the walking log in place. The example uses an independent in-memory history.

## Routine preferences

Remembering a routine is off by default. Its local index holds coarse time-of-day buckets and effort choices for up to 14 calendar dates. It references the existing step history. A time suggestion requires at least two observations and a strict majority of eligible completed days. Goal suggestions require confirmation. The example makes no changes to the plan.
