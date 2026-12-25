# Walk with Amma

**EchoRoots · Sarvam Year-End Hackathon 2026 · Hit the Gym**

[Try Walk with Amma](https://walk-with-amma.vercel.app) · [Watch the 54-second demo](https://walk-with-amma.vercel.app/demo.mp4) · [Open the Day 1 blueprint](docs/blueprint.png)

Two relatives can walk together even if they live in different cities and keep different hours. One walks 500 steps and sends a voice story. The other walks 500 to hear it and can send a reply on the next walk.

![Walk with Amma, showing the daily step goal and three Tamil story milestones](docs/walk.jpg)

## Watch the relay

| Time | What to look for |
| --- | --- |
| [0:08](https://walk-with-amma.vercel.app/demo.mp4#t=8) | Bulbul reads the walking guide in Hindi. The two walkers each take 500 simulated steps to unlock the note. |
| [0:20](https://walk-with-amma.vercel.app/demo.mp4#t=20) | Saaras transcribes a spoken English question. Prism checks the answer. Listen for 0.48–5.14 seconds of the Tamil source. |
| [0:29](https://walk-with-amma.vercel.app/demo.mp4#t=29) | Without another tap, Sarvam 105B uses the previous question to understand “And what did she pick on the way?” The app plays 6.47–8.71 seconds of [the same recording](public/amma0.wav). |
| [0:37](https://walk-with-amma.vercel.app/demo.mp4#t=37) | The daughter prepares her next note. Dictate creates an editable diary entry. She reviews Mayura’s Tamil translation before saving. |

[English captions](public/demo.vtt). The film uses edited screen captures of the live app, the built-in solo relay and prerecorded English microphone input. We shortened the waits. Sound generated the fictional family voices and instrumental score. Bulbul speaks the Hindi guide. Both answers come from the original demo file. In the reply, the automatic translation and suggested question treated jasmine as a name. We corrected those fields in the app before saving.

## Try it in a minute

1. Open **Relay** and take both halves of the solo demo. You’ll hear a Tamil story about a walk to the river. The narrator is fictional and AI-generated.
2. Choose **Ask about the river path**, then **Start conversation**. Ask “Where did she walk as a child?” After the recording plays, ask “What did she pick on the way?” Listen for the two different passages. Say “stop” to release the microphone. Typed questions also work.
3. Go to **Today**. In the demo, tap **+500 steps** for the next voice note. **Exit demo** returns to your actual step count. Simulated steps never advance your history, jasmine chain or a received family walk.

## Take a walk in your language

Choose Tamil, Hindi, Telugu, Kannada, Malayalam, Marathi, Bengali, Gujarati, Punjabi, Odia or English. The same set works for the walking guide, the microphone and timed recordings. There is also a mixed Tamil–English recording option. The app menus are in English, and the three built-in stories have a fictional Tamil narrator. Each person can record in a different language.

1. **Listen to the guide.** On Today, select हिन्दी in the landscape. Tap **Voice cues** to hear the introduction, then try the demo for a spoken milestone. **Hear today’s question** reads one of seven conversation starters. The app uses [local text](lib/guides.ts) and sends only predefined cue text to Bulbul. Family recordings always play in the speaker’s own voice.
2. **Make a diary entry.** Choose **Record**, enter a speaker name, select the recording language and confirm permission. Tap **Dictate a walk**. A pause ends capture and submits the clip automatically, up to 20 seconds. Alternatively upload a recording and choose **Make a diary note**. Check the separate diary text and transcript. Edit the diary freely. Editing the timed transcript removes word alignment. Translate and save on this device.
3. **Ask across languages.** Open your saved story and choose **Ask about this story**. Select the microphone language independently or type a question. For a recording saying “हर 500 कदम पर परिवार की एक कहानी सुनें”, try “How many steps?” or “कितने कदम?” Listen to the Hindi excerpt and compare it with the highlighted words in the full recording. Asking about an unstated price should return no clip.

| Spoken guide | Editable diary | Original excerpt |
| --- | --- | --- |
| ![Walking instructions in Hindi](docs/guide-hi.jpg) | ![Dictate draft alongside the timed transcript](docs/diary-hi.jpg) | ![Prism-checked answer in the original Hindi audio](docs/answer-hi.jpg) |

These screenshots use the synthetic Hindi guide as test input. The [video](https://walk-with-amma.vercel.app/demo.mp4) follows a mother and daughter in Madurai and Chennai.

## Walk with somebody

On an HTTPS phone browser, tap **Start walking**, grant motion access and keep the page visible. A cadence filter estimates steps from accelerometer readings. Each 500 steps reveals a recording. The first 500 also add a jasmine flower to the seven-day view and advance a cycle of prompts to ask your family. The daily goal is 1,500 steps. The next day starts at local midnight. Personal notes take priority and the queue repeats after the last story.

Use **Record** to add a voice note up to 25 seconds. Review the transcript, translation and question before saving. Once you have 500 steps today, open **Relay** and choose a recording you have permission to share. Share or download the file and send it privately with your app link. On another device, open **Relay → Receive a walk** and choose the file. Only steps taken after import count toward the recipient’s half. Open the unlocked story to add a reply. A reply is a new voice note and can travel back as its own relay.

### What stays on the device

- Saved recordings and their text live in IndexedDB. Step totals and earned story IDs live in local storage. Clearing site data removes them. Browser profiles and deployments have separate storage.
- No GPS or account is required. Sensor samples stay on this device. Spoken milestones use a fixed set of phrases. The screen wake lock is best effort. Changing tabs or locking the screen pauses the counter.
- The private diary field is excluded from exports. The matching recording and transcript are shared when you send a relay. A relay is a readable JSON file with one audio clip, the speaker label, title, text, word timings and a question. There is no live sync, encryption or verified fitness attestation. Import files only from trusted people. Someone who opens the raw file can access its contents. Deleting a story locally cannot revoke a copy.
- Motion readings depend on phone placement and browser support. This prototype is a habit tracker. Simulated motion tests do not establish accuracy against a physical pedometer.

## How the voice features work

| Service | Role |
| --- | --- |
| Saaras v4 | [Transcribes](app/api/transcribe/route.ts) recordings and spoken questions, with word times for excerpt playback. |
| Mayura v1 | Translates Indian-language stories and candidate passages into English. English stories receive a Tamil translation. |
| Sarvam 105B | [Suggests titles and questions](app/api/story/route.ts), resolves follow-ups and selects a candidate sentence from multiple choices. |
| Bulbul v4 Flash | [Speaks preset cues and questions](app/api/guide/route.ts) using a voice selected for the guide language. |
| Sarvam Prism | [Checks each candidate](lib/sarvam.mjs) with the Decisions API before playback. A single sentence goes straight to verification with its translation. |
| Dictate | [Cleans a short voice note](app/api/dictate/route.ts) for a private, editable diary while Saaras separately preserves word timing. |

The browser cuts the excerpt from [original PCM samples](lib/evidence.mjs). No family member’s voice is cloned. The mic mutes during conversational playback. Search sends the question, selected speaker labels, word sequences and up to four recent answered turns for inference. Spoken questions also go to transcription. Diary mode sends the audio to Dictate and Saaras. Other languages can be recorded and manually captioned.

Prism must return a valid yes probability of at least 0.65. This is a conservative product setting, not an accuracy guarantee. Translation, word boundaries and relevance can be imperfect. Use full playback to check a passage. A rejected answer plays no excerpt. If verification fails, the app reports the error. For exact matches of a bundled demo script, the authored captions accompany the source words during search.

The three sample WAVs use a fictional Tamil voice created with Sound. Their word timings come from Saaras. The English sample captions are authored from the script. [Illustration and prompt](docs/walk-art.md). A separate [test fixture](public/flight.wav) comes from [Google FLEURS](https://huggingface.co/datasets/google/fleurs), Tamil India dev recording 10232827384701487425, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), converted to mono 16 kHz PCM16.

## Run locally

Use Node 22 and npm. Copy `.env.example` to `.env.local` for a fresh checkout and set `SARVAM_API_KEY` on the server to enable live processing. Without a key, demo playback, walking, manual notes and file relays still work.

```sh
npm ci
npm test
npm run typecheck
npm run build
npm start
```

Use [localhost](http://localhost:3000) for desktop tests and HTTPS for mobile motion and microphone access. The hosted walking app uses its own production-only server secret and sends requests directly to Sarvam from its server. Independent deployments should provide their own Sarvam key. No production credential is present in this branch. The API has best-effort per-instance limits. Use shared quotas before a larger rollout.

The [original EchoRoots journal](https://echoroots-eight.vercel.app) remains available separately. Its source is preserved on [main](https://github.com/barathviswamvm/EchoRoots/tree/main). The default branch for this hackathon project is walk-with-amma.
