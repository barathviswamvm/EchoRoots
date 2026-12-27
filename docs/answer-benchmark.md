# Can a mixed-language question find the right voice?

[Listen to the source recordings and inspect every result](https://walk-with-amma.vercel.app/accuracy) · [Mixed-language results](answer-checks/mixed.json) · [Missing details](answer-checks/absent.json) · [Audio integrity](answer-checks/integrity.json)

## Public replay on December 27

The [same eleven mixed-language prompts](answer-checks/after.json) returned 11 exact, Prism-verified answers on [release 726fd2c](https://github.com/barathviswamvm/EchoRoots/commit/726fd2c8abdc451533323459febdf14d8d1a4625). Median elapsed time was 850 ms and the slowest was 2,343 ms. A separate [English question about the Hindi bicycle clip](answer-checks/replay.json) returned the correct passage in 2,692 ms. These are single runs of text searches. They exclude microphone capture, transcription and playback. Traffic and network conditions can change between runs.

## Baseline on 27 December 2026

We ran the [previous public release](https://github.com/barathviswamvm/EchoRoots/commit/3b69fc1a2566edfe11a5df4a1d00c7a3e74d0451) against two new, code-switched text questions per edition. Each request selected only the first fictional story in that edition. The search had no history. The English edition combines English with Hindi. The other ten combine their local language with English. The interface language for every test was English.

| Test | Passes | What counted |
| --- | --- | --- |
| Answerable mixed-language question | 8 of 11 | Prism verified the exact expected source and word boundaries, then the extracted PCM samples matched the WAV |
| Requested detail missing from the story | 11 of 11 | A successful search explicitly declined to play a passage |
| Local excerpt check on the new build | 66 of 66 | Both prepared word ranges in each of 33 stories preserved every source sample |

The Tamil and Punjabi questions returned no answer. The Gujarati request failed without an HTTP response after 32.47 seconds. Those three misses remain in the denominator. An error, timeout or invalid verdict never counts as a correct refusal.

Across all 11 answerable attempts, the median was 1.562 seconds. The slowest successful answer took 3.228 seconds. A separate [English question about the Hindi bicycle story](three-questions.json) took 28.884 seconds on its first run. These elapsed times cover a text request and its response, including the network. Microphone capture, Saaras transcription and playback are separate. The timings cannot isolate network, cold start or provider delays.

## Changes after that measurement

- A [server-side index](../lib/answer-index.mjs) recognizes only a complete ordered word list in the matching locale. The 33 public scripts carry authored English captions per sentence. The nine completed searches involving Mayura in the mixed batch had a median translation time of 779 ms. That translation call is unnecessary for these captions.
- When an initial question exactly matches one of the two example questions on a single unchanged story, its sentence can go directly to live Prism verification. A compound request, open question or follow-up still goes through Sarvam 105B. The mixed-language probes have no prepared match. The test suite checks this explicitly.
- Only a valid Prism verdict at or above 0.65 permits live playback. Surrounding sentences may clarify a pronoun. The requested fact must occur in the selected sentence. Optional Mayura translations have shorter deadlines. The app never substitutes the translated text for the original voice.
- The [browser request helper](../lib/answer-request.mjs) bounds each transcription and answer request separately to 12 seconds. A stalled request ends with a retry message. It never produces an excerpt. Closing a conversation also aborts pending requests. The index retains no private recordings, transcripts or questions.

## Reproduce

The offline checks require no key. They verify the index, word boundaries, audio samples, changed-script fallback, timeout and cancellation. Mock API decisions test the verification rules independently of model performance.

```sh
node build-tools/answer-integrity.mjs
node --test tests/answer-index.test.mjs tests/ask.test.mjs tests/multilingual.test.mjs
```

For a live comparison, run against a deployment you control with its Sarvam credential configured. These commands consume credits. Each full batch sends eleven requests. Allow the ten-minute window between full batches to respect the app's per-instance request limit. The runner stops on HTTP 429. Add a two-letter edition code such as `ta` to run a single question. The replay command uses just the earlier English question and Hindi script.

```sh
node build-tools/answer-live.mjs https://walk-with-amma.vercel.app replay
node build-tools/answer-live.mjs https://walk-with-amma.vercel.app mixed
node build-tools/answer-live.mjs https://walk-with-amma.vercel.app absent
```

The [runner](../build-tools/answer-live.mjs) writes raw JSON to standard output and returns a nonzero status for any miss. It allows up to 65 seconds per request to expose slow responses independently of the UI deadline. The [questions and expected sentence numbers](../build-tools/answer-cases.mjs) live outside the search code.

These small samples measure text retrieval and audio integrity for fictional recordings. Real accents, background noise, personal archives, open-ended conversations and language quality need additional human testing.
