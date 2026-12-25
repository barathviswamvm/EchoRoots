# EchoRoots

[Open the live journal](https://echoroots-eight.vercel.app) · [Try a short voice note](#try-it) · [Sarvam integration map](#how-the-three-integrations-work)

A Tamil and English family voice journal for the Sarvam Year-End Hackathon 2026, **Call Family More** track.

Paati remembers buying her mother a blue sari with her first salary. Why blue? EchoRoots preserves a short voice note, suggests one question to take into a family call and lets you record a separate reply. The call itself stays private.

![EchoRoots journal showing the fictional blue sari story](docs/journal.jpg)

## Try it

Open **Explore the story**, read the two versions, then select **See Paati’s sample reply**. The four fictional examples are editorial text fixtures. No login or live API calls are needed for them.

On the live site, or locally with a configured key, choose **Record a memory**, name the speaker and select Tamil, English or mixed speech. Record or upload a short, permitted voice note. Listen locally before consenting to transcription. Correct names before translating, review the suggested title and question, then save. Use **Next calls** to copy a question. Add a separate reply after the call. On an unedited transcript, expand **Jump to a word** to hear the original phrasing when timing is available.

## [Ask your journal](https://echoroots-eight.vercel.app/#ask)

Ask “What did Paati buy with her first salary?” in English, choose **Find the moment**, then play the original Tamil excerpt. Expand **Hear the full recording** to check the highlighted passage in context. On a fresh browser, try “Which animals were the first to fly?” with the separate Tamil speech sample.

- Search covers up to 20 recent Tamil or mixed recordings at once. Pick a single recording to search an older one. Edited transcripts, text-only notes and recordings without reliable word timings are excluded.
- Asking sends the question, selected word sequences and speaker labels through the server to Sarvam. The recording stays local during search. The server matches the quote to a continuous sequence of whole words within one sentence and checks whether the passage answers the question. The browser uses the saved Saaras offsets to copy that region’s original PCM samples into a short WAV.
- A match guarantees the quoted words occur in the transcript. Recognition, timing, translation and relevance can still be wrong. If there is no answer, copy the question for the next call. An ambiguous or unverifiable quote produces no excerpt.
- [Tamil sample](public/flight.wav) from [Google FLEURS](https://huggingface.co/datasets/google/fleurs), Tamil India dev recording 10232827384701487425, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Converted to mono 16 kHz PCM16. Word timings and sample transcription from Saaras v4.

## Run locally

Use Node.js 22 and npm. Microphone capture requires localhost or HTTPS.

~~~sh
npm ci
cp -n .env.example .env.local
# Set SARVAM_API_KEY in .env.local, then restart the server.
npm run dev
~~~

Open http://localhost:3000. Without a key, you can record locally, enter your own transcript, translation and question, and save and replay the memory. Keep the key server-side. Never prefix it with NEXT_PUBLIC_. For Vercel use the Next.js preset, Node 22, and a sensitive SARVAM_API_KEY environment variable. Redeploy after setting it.

~~~sh
npm test
npm run typecheck
npm run build
npm start
~~~

## How the three integrations work

The three route handlers call [lib/sarvam.mjs](lib/sarvam.mjs). Requests use the Sarvam API subscription header on the server.

| Product | Route and model | Visible result |
| --- | --- | --- |
| [Saaras](https://docs.sarvam.ai/api-reference/speech-to-text/transcribe) | [Transcribe](app/api/transcribe/route.ts) posts audio to /speech-to-text with saaras:v4 and word timestamps | Editable transcript and tap-to-seek audio |
| [Mayura](https://docs.sarvam.ai/api-reference/text/translate-text) | [Story](app/api/story/route.ts) sends reviewed text to /translate with mayura:v1 | Tamil to English or English to Tamil translation |
| [Sarvam 105B](https://docs.sarvam.ai/api/token-factory/chat-completions) | Story posts the reviewed note and translation to /v2/chat/completions with sarvam-105b | Editable English title and follow-up question validated with Zod |
| Sarvam 105B + Mayura | [Ask](app/api/ask/route.ts) selects a quote, checks it against the timed words, then translates only that passage | English search with original Tamil playback |

## Privacy and scope

- [Browser audio](lib/audio.ts) normalizes a 0.5–25 second clip to mono PCM16 WAV. Uploads are limited to 8 MB before decoding. The server checks the resulting WAV format and length.
- [Journal storage](lib/archive.ts) uses IndexedDB. Records are local to this origin, device and browser profile. They are accessible to anyone with that profile. No account sync or recovery. Clearing site data removes saved notes. Removing a parent story keeps separately recorded replies.
- Live audio and reviewed text pass through the app server and Sarvam. The app has no server database. Local deletion does not control provider retention. Only use stories with consent. The illustration is AI-generated and depicts a fictional character.
- The request guard is a basic per-process throttle. Set a shared gateway quota or firewall rate limit and monitor billing before distributing a live public demo widely. No API key is required for tests. The contract tests use mocked responses and do not demonstrate provider availability.


## Day 1 production checks

Verified on December 25, 2026 with live Sarvam responses. A public English speech test clip returned 22 timed words. The mobile browser flow translated the English transcript into Tamil, generated a question, saved a story, reloaded it, sought to the chosen word and deleted it. A separate Tamil story test returned an English translation and the question “What was the feeling when you handed the saree to your mother?” Generated wording can vary. The audio test used [the public JFK speech fixture](https://github.com/openai/whisper/blob/main/tests/jfk.flac). No private recordings are included.

To reproduce the family example, record the following fictional line, choose Tamil, then check the transcript before continuing.

> என் முதல் சம்பளத்துல அம்மாவுக்கு ஒரு நீலப் புடவை வாங்கினேன்.

Check that the translation preserves the gift, the recipient and the first salary. A question should invite a new detail. If the wording is wrong, edit it before saving.
