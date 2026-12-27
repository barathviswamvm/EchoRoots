# Walk with Amma

**Hit the Gym · Sarvam Year-End Hackathon 2026**

Amma walks at sunrise. I walk after work. She pauses at step 175 of 350 to leave a voice note. I hear her at step 750 of 1,500. **Halfway is the same place for both of us.**

[Start walking](https://walk-with-amma.vercel.app/#welcome) · [Watch the new 60-second demo](https://walk-with-amma.vercel.app/tomorrow.mp4) · [Watch Meet Me Halfway in 4K](https://walk-with-amma.vercel.app/judge) · [Explore the architecture](docs/walking-architecture.md)

[![See you tomorrow. One question today. A reason to walk again.](public/tomorrow.jpg)](https://walk-with-amma.vercel.app/judge#tomorrow)

## Try it now

| Start here | What to do |
| --- | --- |
| [The First 20 Steps](https://walk-with-amma.vercel.app/#twenty) | Turn on sound. Walk with the phone or simulate 20 steps. Hear a fictional family voice at step 10. Practice leaves your daily count unchanged. |
| [Walk on my own](https://walk-with-amma.vercel.app/#walk) | Pick a goal or follow a [guided workout](https://walk-with-amma.vercel.app/#workout). Keep the page visible for step counting. On iPhone the screen-off timer tracks time only. |
| [Tomorrow’s Question](https://walk-with-amma.vercel.app/#tomorrow) | Try the preview alone, or pair with someone and compare codes. Pick a question. Your partner can pause, record up to five seconds, review and send. Hear the reply halfway through your next day’s walk. |
| [Two languages, one walk](https://walk-with-amma.vercel.app/#conversation) | Translate a sample live, tap a transcript word to hear the original and swap languages to reply. Watch the three service timings. |

**Our own goals** uses each walker’s progress. The separate **500 steps** story needs 500 steps from each person. After two full days away, an optional shorter target based on recent walks helps you restart without changing your goal.

## One family, two languages

Each walker can choose English, Tamil, Hindi, Telugu, Kannada, Malayalam, Bengali, Marathi, Gujarati, Punjabi or Odia. Choose one of three prompts and the other person sees it in their language. A custom question stays in your own words.

Private paired clips are encrypted on the device. The relay makes up to four notes per sender available for up to 48 hours. The listening browser handles step eligibility. [How pairing and deletion work](docs/walk-beside-me.md)

Live translation is a separate, optional activity on one device. Use a fictional sample or give permission to process a recording. Saaras transcribes it, Mayura translates it and Sarvam 105B checks the wording against the transcript and suggests a follow-up. Review the text against the original. Paired notes never enter this flow automatically.

## Verify the build

- [Watch a paired unlock](https://walk-with-amma.vercel.app/judge#proof) or [repeat the next-day test](docs/field-test.md#a-next-day-reply-across-two-languages). Two isolated browser profiles used simulated motion, date and microphone input. The reply stayed locked at 49/100 and played at 50/100 with autoplay enabled.
- [Compare two phone reports locally](https://walk-with-amma.vercel.app/#field). Outdoor step accuracy and next-day participation still need volunteer tests.
- [Inspect the answer benchmark](docs/answer-benchmark.md), [trace all eleven Sarvam integrations](docs/feature-guide.md#how-the-eleven-sarvam-products-work) or [review the Cowork runs](https://walk-with-amma.vercel.app/cowork).

## Run locally

Use Node 22. For a fresh checkout, copy `.env.example` to `.env.local` and set `SARVAM_API_KEY` for live services. Practice and sample playback work without a key.

```sh
npm ci
npm test
npm run typecheck
npm run build
LOCAL_PAIR_TEST=1 npm start
```

Local pairing resets on restart and is disabled on Vercel. Production pairing needs private Vercel Blob storage. Keep all secrets server-side. See [Voice Agents and storage setup](docs/feature-guide.md#run-locally), [Cowork setup](cowork/README.md#workspace-owner-setup) and the [full feature guide](docs/feature-guide.md).

The original [EchoRoots journal](https://echoroots-eight.vercel.app) remains separate on [main](https://github.com/barathviswamvm/EchoRoots/tree/main).
