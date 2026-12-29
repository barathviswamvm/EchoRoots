# What we checked on December 29

[Reproduce the step check](https://walk-with-amma.vercel.app/judge#checks) · [View the continuous recording](https://walk-with-amma.vercel.app/judge#proof) · [Run a consented field test](field-test.md)

| Test | Observation | Scope |
| --- | --- | --- |
| Automated tests | 277 passed, no skipped tests | Node 22, `npm test` |
| First walk | Play a sample, read captions, enter the large controls and listen | 11 languages, mobile Chromium and WebKit simulations |
| Network interruption | Blocking the English sample showed text. After restoring access, retry reached 750 | Browser request failure, not a full offline walk |
| Five-scene tour | Both original passages, playback count, next question, weekly links and audio timer | All 11 languages at 320 px WebKit and 390 px Chromium, plus English and Hindi desktop Chromium |
| Tour on a slow connection | Delayed the app scripts and checked that the language selector only became available once the tour could respond. Switched through all 11 languages, reloaded the Tamil link and played the halfway note | Chromium and WebKit, simulated mobile viewports |
| Story library | 33 recordings and 66 prepared answer ranges checked in both engines | Fictional Bulbul audio, indexed passages |
| Paired next day | Audio stayed locked one step before 50/100, 75/150 and 100/200 and played at each threshold | Three local two-profile runs, simulated movement, date and mic |
| Timed caption | Sender at 175/350, listener locked at 749/1,500. At 750, voice and caption available. Reply reversed the languages | Two profiles, real local relay and browser encryption, synthetic sensors and stubbed speech responses |
| Live language services | Tamil to English and English to Tamil both returned a transcript and translation. One English question about taking the long route became a Tamil question about distance | Fictional clips. AI captions can be imprecise. Sender review and original playback remain essential |
| Outcome | A simulated first playback at 760 and finish at 990 yielded 230, including in the details panel | Both engines, 11 languages |
| Android pocket companion | Started at 0, locked the emulator, injected 16 acceleration cycles, woke it and saved 16 | Pixel Fold emulator, no physical sensor validation |
| Weekly export | Downloaded 720 × 1280 H.264 films with AAC audio, approximately 30 seconds each | Chromium and WebKit on a Mac, example week |
| [Demo](https://walk-with-amma.vercel.app/final-walk.mp4) | 116 seconds, 24 fps, H.264 and AAC in 3840 × 2160 and 1920 × 1080. The [player](https://walk-with-amma.vercel.app/demo) includes 46 English captions and seven optional tap targets | Animation and app recordings with simulated motion, simulated microphone input and fictional voices |
| Tap along | Paused on all seven targets, used both the ring and the labelled controls, restarted, switched to uninterrupted playback and toggled captions | Mobile viewport simulations and desktop windows in Chromium and WebKit. Layouts checked from 320 to 1440 px |
| Tamil voice goal, 00:11 | Saaras transcribed the spoken goal as 1,000 steps and Bulbul read it back in Tamil | Simulated microphone with a fictional sample. The recording shortens processing time |
| Hindi story, 01:11 | Sarvam 105B selected words 0 through 7 and Prism verified the answer. The app played the original Hindi audio from 0.06 s to 2.38 s | The film replays the recorded service result for the same English question |
| Cowork challenge, 01:24 | Two fictional stories produced “Yellow bag and last bench” and the cue “Find a flash of yellow.” The challenge was pinned to Today | Recorded service result. The film does not show a real 500-step completion |
| Paired recording, 00:39–00:49 | The receiver decrypted the same audio bytes sent by the first browser. Playback started at 750/1,500 for a note sent at 175/350 | Two separate local browser profiles. The Tamil transcript and Hindi translation that follow use a separate recording of a Sarvam response with the wait removed. The Hindi draft uses a masculine verb for Amma |

## What remains unproven

An early first-time tester found the distinction between a fitness app and a memory archive unclear. The opening now demonstrates the halfway rule and puts solo and paired walking within reach. This is one usability observation. We have not run a controlled outcome study. No physical phone-pair success rate, iPhone background step count, native-speaker approval or increase in walking is claimed.

To repeat the browser checks, start the application with local pairing enabled as described in the README. Use isolated browser profiles on localhost. Try a walk with personal goals of 350 and 1,500. Pause the first browser at 175, review a note and send. With automatic playback enabled on the second, check 749, then 750. The [field protocol](field-test.md) separates automatically logged events from the manual count and requires consent for sharing results.
