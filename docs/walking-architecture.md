# Walk with Amma | What happens between two walks

[Try three Hindi memories](https://walk-with-amma.vercel.app/?lang=hi#stories) · [15 seconds of source playback](https://walk-with-amma.vercel.app/checkpoint2.mp4) · [Cowork example](https://walk-with-amma.vercel.app/cowork)

```mermaid
flowchart TB
  subgraph Phone["On each phone"]
    A[Motion samples] --> B[Cadence filter]
    B --> C[Local step history]
    C --> D[500 step milestones]
    E[Home language] --> F[Three story cards]
    D --> G[Story player]
    F --> G
    G --> AA[Load one MP3 on demand]
    AA --> AB[Timed captions and two answer ranges]
    AC[Incoming audio playing event] --> AD[First playback step for local day]
    C --> AE[Daily total minus first playback step]
    AD --> AE
    AE --> AF[Workout summary and optional calculation]
    AF --> AG{Read aloud with consent?}
    AG -->|Yes| AH[Validated numbers and locale to Bulbul]
    AG -->|No| AI[Local text only]
    H[Consented recording] --> I[(Local story archive)]
    I --> G
    J[Pin a challenge] --> K[500 new steps]
    C --> K
    K --> L[Unlock reflection question]
    L --> H
  end
  subgraph Server["Server routes"]
    M[Private family pairing] --> N[Check both walkers]
    O[Two fictional story IDs] --> P[Validate language and look up published text]
    P --> Q[Versioned Sarvam Cowork agent]
    Q --> R[Check structure and script • use an authored walking cue]
    S[Saaras word boundaries] --> T[Match transcript span with 105B]
  end
  C --> M
  N --> G
  F --> O
  R --> J
  H -->|When selected| S
  T -->|Indices only for audio selection| G
  G --> U[Play the source audio between two timestamps]
```

## Two walkers, one meeting point

![The real-time and asynchronous paths](../public/architecture.svg)

A sender can opt into captions before encryption. The outgoing WAV is transcribed with Saaras. The transcript goes to Mayura and 105B. Review the text before sending. The relay receives an encrypted payload with the original audio and optional target-language text. The receiving player can reverse language preferences for the next reply without re-uploading the received note. A failed translation still permits voice-only delivery.

The browser estimates usual cadence from the median of at least two prior measured days in the last week. A check-in can start up to 60 seconds at an easier pace during the brisk phase. Only the simulation derives step counts from the planned pace. Challenge films use local rendering and an optional approved audio excerpt. [Release evidence](release-checks.md)

[Explore the interactive map](https://walk-with-amma.vercel.app/judge#how-it-works) · [Private delivery and expiry](walk-beside-me.md) · [Conversation and mic controls](walk-talk.md) · [Two-phone protocol](field-test.md)

A phone estimates steps from motion events while the app remains visible. The approved pair exchanges encrypted goal and step summaries. A separate encrypted marker carries a frozen fraction and the earliest local date. The recipient checks the fraction against their own goal before asking for the WAV. A fresh server membership check precedes a replay. The incentive depends on browser-controlled step data. The classic 500-step archive gate is independent.

The [seven-day planner](../app/seven.tsx) uses the prior seven complete local days and up to six complete partner days. Three or more active days enable a median estimate. Otherwise a suggested baseline stays at or below 500 and the chosen goal. Saved plans respect a subsequently lowered goal. Fewer than four active days give three walk days. Otherwise there are five. A saved schedule stays local to its language and expires after seven days. The optional live layer uses two pairs drawn from three published stories. The [schedule](../lib/seven-days.mjs) and targets remain under device control even if either request fails.

## One answer, traced

**[पहली साइकिल](https://walk-with-amma.vercel.app/?lang=hi#minute)** is a fictional memory voiced with Bulbul. Its two questions are “Who taught me to cycle?” and “When did he let go?” The [timing file](../lib/family-stories.json) puts the first answer at 0.061–2.379 seconds and the second at 2.740–5.065 seconds in [one recording](../public/family/hi.wav). The tour plays those prepared ranges. The 15-second capture shows the questions and both playheads. No live inference is implied by the recording.

**Ask on a real saved story** uses a separate path. [Saaras](../lib/sarvam.mjs) supplies a word index and times. [Ask](../app/ask.tsx) can transcribe the mic and carry recent context forward. A matched excerpt refers to a word range in the selected source. The player slices the original recording. Translation can aid comprehension. The system can decline a match. A family member's voice is never synthesized as the answer.

## One walking challenge, traced

1. In [Stories from home](../app/walk-stories.tsx), select two cards and tap **Plan a walk**. Each language has three possible pairs.
2. [POST /api/cowork](../app/api/cowork/route.ts) accepts exactly two distinct IDs from one language. Weekly planning can add an integer active-day count from zero to seven. A free-text prompt, an unknown property, a personal archive ID or a mixed-language pair fails before a model call.
3. The server fills in two published scenes, opens an isolated conversation with [Walk with Amma](../lib/walking-agent.mjs) and reads its structured response. The agent has no built-in tools enabled. The app checks all three fields and restricts the walking cue to an authored line. It never uses the model to count steps.
4. The walker chooses whether to keep the result. The [pinned challenge](../app/companion.tsx) stores a baseline on this device. Only an increase of 500 in the saved step total opens the question. Demo steps cannot do that. A question is an invitation to record, with no automatic upload.
5. The separate [Sunday Letter](../cowork/README.md) still lets someone review an export before using Cowork. The [MCP route](../app/api/mcp/route.ts) is read-only. These are distinct from the live agent.

## Verification and limits

- The server uses the walking project's production key. The [owner setup command](../build-tools/setup-cowork.mjs) handles versioning outside the public route. Each operation has a time limit. Temporary rate limits are per running server instance.
- [Automated tests](../tests/agent.test.mjs) cover three milestones per language, WAV length, two answer ranges, response validation and rejection of repeated or mixed-language inputs.
- A browser pedometer can miss movement. Use the [20-step check](https://walk-with-amma.vercel.app/#check) before a session. Keep the screen visible. A demo, a sensor estimate and a manually imported count are different kinds of evidence.
- The first invitation is most useful when a relative can actually finish a walk, then listen in a familiar language. Native speaker review and physical two-phone walk tests remain important before broader use.
