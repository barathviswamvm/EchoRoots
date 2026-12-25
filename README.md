# Walk with Amma

**EchoRoots · Sarvam Year-End Hackathon 2026 · Hit the Gym**

[Try Walk with Amma](https://walk-with-amma.vercel.app) · [Watch the 42-second demo](https://walk-with-amma.vercel.app/demo.mp4) · [Open the Day 1 blueprint](docs/blueprint.png)

Two relatives can walk together even if they live in different cities and keep different hours. One walks 500 steps and sends a voice story. The other walks 500 to hear it and can send a reply on the next walk.

![Walk with Amma, showing the daily step goal and three Tamil story milestones](docs/walk.jpg)

## Try it in a minute

1. Open **Relay** and take both halves of the solo demo. You’ll hear a Tamil story about a walk to the river. The narrator is fictional and AI-generated.
2. Choose **Ask about the river path**, then **Start conversation**. Ask “Where did she walk as a child?” After the recording plays, ask “What did she pick on the way?” Listen for the two different passages. Say “stop” to release the microphone. Typed questions also work.
3. Go to **Today**. In the demo, tap **+500 steps** for the next voice note. **Exit demo** returns to your actual step count. Simulated steps never advance your history, jasmine chain or a received family walk.

## Walking guide in ten Indian languages

On **Today**, open the language picker in the top right of the landscape. Try **हिन्दी**, then the demo. Your walking controls, milestones, three story captions and seven daily questions follow your choice. The recorded Tamil stays the same. Use the daily question to start a recording with its language preselected.

| Walking guide | Supported features |
| --- | --- |
| Tamil, Hindi, Telugu, Kannada, Malayalam | Step guidance, captions, family prompts and manual recording |
| Marathi, Bengali, Gujarati, Punjabi, Odia | Step guidance, captions, family prompts and manual recording |
| English | Default guide, voice and typed questions |

These are local translations in [guides.ts](lib/guides.ts). Speech recognition in the recording flow is enabled for Tamil, mixed Tamil and English, and English. The language picker changes the walking experience. Navigation and the voice search interface stay in English.

## Walk with somebody

On an HTTPS phone browser, tap **Start walking**, grant motion access and keep the page visible. A cadence filter estimates steps from accelerometer readings. Each 500 steps reveals a recording. The first 500 also add a jasmine flower to the seven-day view and advance a cycle of prompts to ask your family. The daily goal is 1,500 steps. The next day starts at local midnight. Personal notes take priority and the queue repeats after the last story.

Use **Record** to add a voice note up to 25 seconds. Review the transcript, translation and question before saving. Once you have 500 steps today, open **Relay** and choose a recording you have permission to share. Share or download the file and send it privately with your app link. On another device, open **Relay → Receive a walk** and choose the file. Only steps taken after import count toward the recipient’s half. Open the unlocked story to add a reply. A reply is a new voice note and can travel back as its own relay.

### What stays on the device

- Saved recordings and their text live in IndexedDB. Step totals and earned story IDs live in local storage. Clearing site data removes them. Browser profiles and deployments have separate storage.
- No GPS or account is required. The app sends no step counts or sensor samples to Sarvam. The screen wake lock is best effort. Changing tabs or locking the screen pauses the counter.
- A relay is a readable JSON file with one audio clip, the speaker label, title, text, word timings and a question. There is no live sync, encryption or verified fitness attestation. Import files only from trusted people. Someone who opens the raw file can access its contents. Deleting a story locally cannot revoke a copy.
- Motion readings depend on phone placement and browser support. This prototype is a habit tracker. Simulated motion tests do not establish accuracy against a physical pedometer.

## How the voice features work

| Service | Role |
| --- | --- |
| Saaras v4 | Transcribes consented notes and English voice queries. Supplies word times for Tamil clips. |
| Mayura v1 | Translates between English and Tamil. Review names and local expressions carefully. |
| Sarvam 105B | Suggests a title and next question, resolves follow-ups and checks whether a recorded sentence answers a query. |

The browser cuts a bounded excerpt from the original PCM data. No family member’s voice is cloned. Voice conversations mute the mic during playback and keep up to four answered turns in memory. Search sends the English question, selected speaker labels and word sequences for inference. Spoken questions also go to transcription. Voice search supports timed Tamil and Tamil-English notes. Changing a transcript removes its alignment. Other languages can be recorded, manually captioned and shared.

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

Use [localhost](http://localhost:3000) for desktop tests and HTTPS for mobile motion and microphone access. The hosted walking app sends its three processing requests through the existing EchoRoots API. Independent deployments should provide their own Sarvam key. No production credential is present in this branch. The API has best-effort per-instance limits. Use shared quotas before a larger rollout.

The [original EchoRoots journal](https://echoroots-eight.vercel.app) remains available separately. Its source is preserved on [main](https://github.com/barathviswamvm/EchoRoots/tree/main). The default branch for this hackathon project is walk-with-amma.
