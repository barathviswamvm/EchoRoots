# Walk Beside Me

[Try the walk](https://walk-with-amma.vercel.app/#beside) · [हिन्दी](https://walk-with-amma.vercel.app/?lang=hi#beside) · [தமிழ்](https://walk-with-amma.vercel.app/?lang=ta#beside)

Amma has 350 steps in mind this morning. Anu plans 1,500 after work. At 175 steps Amma pauses and leaves a few words. Anu hears that recording at 750 steps. They both reach the banyan when each has completed their own goal.

<p>
  <img src="beside-playing.png" width="38%" alt="A private recording plays at 750 of 1,500 steps, matching 175 of 350 on the other phone." />
  <img src="beside-finished.png" width="38%" alt="Both walkers have reached the banyan at their own goals of 1,500 and 350 steps." />
</p>

These images show two Chrome profiles, simulated motion events and a fictional Hindi recording supplied through a test microphone. They demonstrate the app flow. They do not measure a phone’s sensor accuracy or a family’s long-term use.

## Try it

- **One screen** — Open Together, choose **Our own goals** and tap **Try the halfway point** before pairing. This plays a fictional story in the selected language and leaves your steps unchanged. The sample uses two example goals.
- **Two phones** — Each walker chooses **Edit goal**. One opens **Walk with family**, creates a private invitation and shares it directly. The second joins. Compare the codes privately before approving. Open Together on both devices.
- **Walk when convenient** — Tap **Walk together** with motion access enabled and keep the page visible. **Join live sync** refreshes both counters about every five seconds while both pages are open. You can also walk separately and sync later.
- **Leave a message** — After taking some steps, stop somewhere safe and tap **Pause walk**. Choose **Leave my voice here**, record up to five seconds, preview the result and choose **Send privately** or **Discard**. Tick **For tomorrow** to leave a message for the next calendar date.
- **Listen and reply** — On the receiving phone, a lock shows the required step count. Leave Together open and enable **Play new notes as I walk** for automatic playback in the active walk. If the browser blocks autoplay, tap **Listen now** when stopped. Reply the same way.
- **Classic walk** — The **500 steps** tab keeps the equal-step meeting and one-day cheers. Existing story, relay and garden milestones still require their usual steps. Changing your daily goal never unlocks a classic story early.

## How the timing works

Each walker sets a daily target from 50 to 50,000 steps. After three active days in the previous seven full days, **Edit goal** can suggest the walker’s median rounded to 50. The walker decides whether to accept it. The two progress bars are independent and stop at 100%.

The app saves the sender’s step count and goal at recording time. It computes the receiver’s threshold as `ceil(min(senderSteps, senderGoal) × receiverGoal / senderGoal)`. That avoids early playback from rounding the displayed percentages. The sender’s later edits leave that fraction unchanged. Editing the receiver’s goal recalculates the threshold.

Dates use the sender’s local calendar when setting the earliest date and the listener’s local calendar when opening the note. **For tomorrow** advances the date by one calendar day, including at year-end. Each new day starts with the listener’s new step total. Across time zones the two midnights may differ. The expiry clock runs from sending, including time spent waiting for tomorrow. A note still within its lifetime can open again on a later walk at the same fraction.

## Privacy and limits

Pairing shares the walker’s nickname, goal and daily steps with the approved partner. Only send your own voice. The browser converts the short recording to WAV and encrypts the audio and timing separately using the private pair key. By default these clips stay outside speech services and the story archive. If the sender explicitly opts in for one clip, the app sends the draft to its transcription route for Saaras and the text to Mayura and 105B before encryption. Review the approximate caption alongside the transcript, then send it with the original or cancel the translation for voice alone. The receiver hears the original audio. Keep invitations private.

The service keeps up to four available notes per sender. It checks the pairing and membership whenever a phone lists or requests a note. The listening phone checks the date and step threshold. That step check is a walking incentive under the user’s control. A paired person who controls their browser can access shared data. Do not use it to keep a secret from the listener.

Server access ends at the earlier of 48 hours after sending or the end of the pairing. Removing the pair blocks subsequent requests. When either walker leaves, a partner who is already playing a message may hear it until the next sync. Anything copied outside the app cannot be recalled. Older displaced messages are removed from the available list. Encrypted storage is scheduled for deletion in one or two days, with whole-day rounding. A private, uncached storage read and a fresh membership check are used for each replay. Automatic playback needs a visible page and network access.

## Verification

Run `node --test tests/beside.test.mjs tests/group.test.mjs tests/pair.test.mjs`. The tests cover ratio boundaries, tomorrow at year-end, goal limits, expiry, membership, superseded clips, disconnection and all eleven label sets. For local browser checks, start the app with `LOCAL_PAIR_TEST=1 npm run dev`. This opt-in, in-memory test store is disabled on Vercel. Use separate browser profiles.

In a local two-profile test, the sender stopped at 175 of 350 and sent a fictional Hindi recording. The listener’s note remained locked at 749 of 1,500. Playback began at 750. Both profiles completed their separate goals, while the classic view still required the first walker to reach 500. All eleven unpaired previews played at 320 CSS pixels without horizontal page overflow.

For a field test, repeat the steps on separate phones with consenting adults. Count 100 steps manually, compare each phone’s reading, verify the private message and note any assistance needed. Check again the next day before reporting repeat use.

[Timing and message formats](../lib/beside.mjs) · [Receiver](../app/beside.tsx) · [Paired walk](../app/together.tsx) · [Service](../lib/group-server.mjs) · [Storage](../app/api/group/route.ts)
