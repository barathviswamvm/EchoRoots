# Seven days together

[Open the challenge](https://walk-with-amma.vercel.app/#family-week) · [Explore a fictional week](https://walk-with-amma.vercel.app/#family-week-demo) · [हिन्दी](https://walk-with-amma.vercel.app/?lang=hi#family-week-demo) · [தமிழ்](https://walk-with-amma.vercel.app/?lang=ta#family-week-demo)

Two people choose different goals and see when they both follow through. The week uses local calendar dates, so walks can happen at different times of day. A person aiming for 350 steps can contribute exactly as much as one aiming for 1,500.

## Try it in a minute

1. Open the fictional week and select a green check. Both walkers reached their individual goals. The example shows **4 of 5** shared walk days.
2. Select day two. One walker reached their target, the other did not. Select the leaf on day three to see a scheduled recovery day.
3. Compare the two bars. In this fictional example the first person reached 1,500 steps on three of five comparable days in the previous week and five of five in the challenge week. The comparison describes recorded activity and cannot establish why it changed.
4. Choose **Back** to leave the example. It never writes steps, creates a pair or publishes challenge progress.

## Walk with another person

Pair the phones, approve the matching code and open **Seven days together** on each. The challenge is available from the family connection, the workout summary and the footer. Choose a challenge goal at or below your daily step goal, read what your partner can see, then invite them. On their phone, select **Join this week** after syncing. Each person can choose a different language. The goal for the week stays fixed, so changing your usual daily goal does not rewrite previous results.

- Days 3 and 6 are for recovery. Either person can also choose **Rest today** and undo that choice on the same date. Extra recovery removes that date from the shared denominator. It leaves each person's steps and the rest of the app unchanged.
- The count of shared days uses dates when both people had joined and both had a scheduled walk. Joining partway through never earns earlier dates. A check appears after each phone records enough steps and the paired profiles sync. Use **Sync now** to refresh.
- The comparison uses the same weekdays and the same challenge goal one week earlier. It excludes today, future days, personal rest days and days before joining. The app reports days with a recorded goal hit. Missing records provide no evidence of a hit. Without a prior record on any comparable date, the panel reports that the comparison is unavailable.
- A completed week stays visible until you leave. **Leave this challenge** removes your week from the paired profile on the next successful sync. It retains your local steps. Start another week by leaving the previous one. If the two phones chose different start dates, either person can leave their own week and accept the other date.

## Privacy and evidence

The existing paired profile already shares the nickname, daily goal and up to seven dates of step totals from the start of pairing. Opting in adds the start date, personal challenge goal, date joined, extra recovery days and dates when the goal was reached to that same encrypted profile. Your prior-week comparison stays on the device. The challenge sends no requests to a model and creates no public leaderboard. Use a current version of the app on both phones.

The real challenge reads recorded or imported daily steps. The simulated walk has its own store and cannot add challenge achievements. The fictional example demonstrates how to interpret the results. Outdoor use and a week of real participant retention still need to be measured.

## Verification

Run `node --test tests/family-week.test.mjs tests/pair.test.mjs tests/stepfile.test.mjs` from the repository root. The tests cover New Year rollover, unequal goals, independent recovery choices, late joiners, mismatched dates, prior-week comparisons, malformed data, both paired profile formats and all eleven language catalogs.

### A story for each day

Choose any day for its prompt. The prompts include a place to notice, the way to school, a sound from home, a question, encouragement, a rest-day memory and the week in review. A prior-week comparison only appears when every eligible prior date has a recorded count. A recorded zero remains valid.

### Keep the week

Open the weekly report in a browser that supports video capture and recording. Tap the film button and keep the page visible during the 30-second render. Save the result locally. The example uses fictional audio. For a personal film, choose no voice or select a permitted excerpt and explicitly confirm sharing rights before including it. The browser combines local numbers, joint goal days and optionally the first ten seconds of that recording. A private export does not publish anything. If the browser lacks recording support, the report remains available.
