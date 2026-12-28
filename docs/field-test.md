# Two phones and one halfway note

[Start a check](https://walk-with-amma.vercel.app/#field) · [Try the halfway point](https://walk-with-amma.vercel.app/#beside) · [How private pairing works](walk-beside-me.md)

## What the automated run demonstrated

Two independent Chrome profiles used separate storage, synthetic motion events and a fictional Hindi WAV as the microphone input. The test used the real browser recorder, pairing service with local test storage, client encryption and audio player. The profiles followed the private invite and approval flow. One set a 350-step goal. The other kept 1,500.

| Event | Observed result |
| --- | --- |
| First walker paused at 175 and sent the reviewed clip | The second browser received a locked 50% note |
| Listener reached 749, with automatic playback enabled | The note stayed locked |
| Listener reached 750 | Playback started and the local field check observed it |
| Both finished | Both progress bars read 100% and the postcard became available |
| Return to the 500-step mode | The walker with 350 steps had yet to earn that milestone |
| End connection | The two-browser session closed |

[Eligibility checks](../tests/beside.test.mjs) · [Counting checks](../tests/pilot.test.mjs) · [Screenshots](walk-beside-me.md)

The 90-second film uses edited screen captures, simulated motion, a fictional recording and recorded service responses. Its original-audio search uses a separate, transcribed copy of the full bicycle story. Short private notes never enter that search.

## A next-day reply across two languages

[Reproduce this test](../build-tools/tomorrow-pair.cjs) in two separate Chrome contexts. The run uses synthetic motion, a fictional microphone input and a simulated change of date. Nothing goes to a speech service.

| Action | Observed result |
| --- | --- |
| Approve the same pairing code, then choose a childhood question in English | The other browser displayed the Hindi wording |
| Record a short answer in the Hindi interface and send it | The relay received encrypted audio and the first browser showed a locked note |
| Reach 55 of 100 steps on the day of the question | The note remained locked |
| Advance the listener’s date and reach 49 steps | The player still had no access through the walking UI |
| Turn on autoplay before walking and reach 50 | The received WAV matched the preview byte for byte. The active field check and local comparison recorded the first playback at 50 |

The report now compares the expected unlock step with the first step at which playback actually began. The next-day test recorded **50 → 50**, a difference of zero steps. If playback waits for a tap, the difference includes that wait. A missing playback stays unmeasured. Neither value measures sensor accuracy.

### Repeat locally

With Node 22, Chrome and the app dependencies installed, run these in the repository root. The optional Playwright install leaves the manifest and lockfile unchanged.

```sh
npm install --no-save --package-lock=false playwright
npm run build
LOCAL_PAIR_TEST=1 npm start
```

In a second terminal, run `node build-tools/tomorrow-pair.cjs`. Both terminals should use the same `PORT` if you change it from 3000. The script accepts only localhost, blocks external requests and uses disposable browser profiles. Pairing resets when the local server stops.

### Compare two field checks

Open [Check two phones](https://walk-with-amma.vercel.app/#field) and expand **Compare two checks**. Select a different export from each participant in the same walk. The app reads the two files locally. A blank event means it was not observed. Two different exports cannot prove that they came from the same walk, so confirm that with the walkers. The checks in the film use test data. New exports include the absolute daily step at first incoming playback when observed, separately from the number of steps taken during this check. An older export or a walk with no playback shows a dash. A playback step alone does not establish how many physical steps the walker took.

## Physical pilot protocol

No volunteer results have been collected here. The automated exercise does not establish real pedometer accuracy or habit retention.

1. Invite three consenting adult pairs. Use two actual phones for each pair, ideally different platforms. Let people choose their languages and comfortable goals. Stop somewhere safe before touching the screen. Use fictional content. Keep pairing codes, names and recordings private.
2. On both phones, tap **Check two phones → Start check** before pairing. The start action is optional. The check stays local. A pairing time of zero means the phones were already paired. Record any help the observer provides separately.
3. Pair and approve the codes. Walk with the page visible, pausing to record a five-second note in Walk Beside Me. Send it privately. On the receiving phone, enable automatic playback and walk past the mark. The check listens for the first playback of a received Walk Beside Me note. It excludes demos, the classic Relay and outgoing previews.
4. For a step comparison, count every step from start to finish manually. Do not import steps. Stop tracking before reopening the check from the footer. Type the count or leave it empty if unavailable. Finish and download the local JSON. Unobserved timings and unentered counts stay empty. A browser change or a cleared profile loses the test.
5. Reopen the same profile on the following local calendar day. Start tracking and take a short walk. Download again to check whether the app observed active tracking with a positive step count. This does not establish why someone returned. Delete the saved check when done.
6. Report counts with denominators for unaided pairing, both walkers reaching their own goals, incoming playback and next-day activity. Record discrepancies by platform and phone placement. Publish only with explicit permission. Three pairs can identify usability issues, not long-term health effects.

| Pair | Devices and languages | Help needed | Manual vs device count | Note played | Returned next day |
| --- | --- | --- | --- | --- | --- |
| 1 | — | — | — | — | — |
| 2 | — | — | — | — | — |
| 3 | — | — | — | — | — |

## Three-pair summary

Each participant starts an individual check on their own phone before pairing. Choose daily goals first. After the walk, optionally record whether pairing required help. Each participant finishes the check and exports the file privately. Repeat the export after the next day's walk to include that observation.

Open [Check two phones](https://walk-with-amma.vercel.app/#field) and expand **Three-pair field check**. Select two finished reports from the same walk for each pair. Use the latest export per phone. Files are read locally. The sheet rejects identical reports, unexpected fields and checks marked as including imports. It cannot authenticate the devices or identify two different exports of the same walk. The observer needs to verify the pairing and provenance.

- Unaided pairing requires a recorded response on both devices and an observed pairing. Leave the question blank if it was already paired.
- Goal completion uses the daily goal at the start of the check. It needs observed tracking and a goal that had yet to be reached. Missing information is excluded.
- On-time playback counts first plays at the expected step among reports with both step numbers. Each phone contributes at most one observation. A delayed manual tap can affect the result.
- Mean absolute step error is the average absolute difference from the walker's manual count. The worksheet shows how many phones had that reference.
- Next-day counts record observations only. A report exported early cannot establish a missed walk.

After all three pairs are loaded, confirm that participants consented and walked on physical devices before downloading the aggregate JSON. Closing the worksheet clears the loaded exports. The original phone checks remain on their own devices until removed.

Two simulated browser profiles also verified that milestone notices start off, playback status is shared only on request and a later sync removes it after withdrawal. These checks and the synthetic worksheet fixtures do not populate the volunteer table.

## Three simulated pairs

On 28 December we repeated the same next-day question with three sets of goals in isolated Chromium profiles. Each run used a fresh pair, a simulated clock, scripted motion and a fictional Hindi WAV through a simulated microphone. No human walking measurements were collected.

| Listener goal | Sender goal | Still locked | First playback | Audio matched preview |
| ---: | ---: | ---: | ---: | :---: |
| 100 | 200 | 49 | 50 | Yes |
| 150 | 300 | 74 | 75 | Yes |
| 200 | 400 | 99 | 100 | Yes |

For each row, follow the next-day test above. On the recording day, take five steps beyond halfway and check that tomorrow's reply stays locked. Move the two clocks forward one day and opt into automatic playback. Stop one step below the threshold, then take the last step. Compare the received audio with the recorded preview and check the playback step. Enable the playback status, sync, withdraw it and sync again. Finally pass the daily goal and check for the finish notice.

The three-pair **Preview** in the app is a separate example that deliberately includes a late playback, a missed goal and a missing manual count. It exercises the summary calculations. It cannot populate the worksheet or download a volunteer report. Phone results are still pending.

### Day 5 completion checklist

The field worksheet counts accepted file pairs from 0 to 3. Select the two exports for each walk together. Replace a mismatched pair before you proceed. Closing the worksheet clears the browser’s temporary selections. The demonstration stays separate and cannot be exported as real phone evidence.

For each consented walk, write down the step at which the family note became available, the step when the listener actually heard it, and the daily count at the end. Compare the last two numbers with the finish card. Repeat once with playback delayed and once with no audio. A replay should leave the first playback step unchanged. Ask each walker privately whether they wanted to keep walking, then record the response separately from the counts. Do not infer motivation from distance alone.

Physical paired results are still pending.
