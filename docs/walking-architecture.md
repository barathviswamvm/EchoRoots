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

## One answer, traced

**[पहली साइकिल](https://walk-with-amma.vercel.app/?lang=hi#minute)** is a fictional memory voiced with Bulbul. Its two questions are “Who taught me to cycle?” and “When did he let go?” The [timing file](../lib/family-stories.json) puts the first answer at 0.061–2.379 seconds and the second at 2.740–5.065 seconds in [one recording](../public/family/hi.wav). The tour plays those prepared ranges. The 15-second capture shows the questions and both playheads. No live inference is implied by the recording.

**Ask on a real saved story** uses a separate path. [Saaras](../lib/sarvam.mjs) supplies a word index and times. [Ask](../app/ask.tsx) can transcribe the mic and carry recent context forward. A matched excerpt refers to a word range in the selected source. The player slices the original recording. Translation can aid comprehension. The system can decline a match. A family member's voice is never synthesized as the answer.

## One walking challenge, traced

1. In [Stories from home](../app/walk-stories.tsx), select two cards and tap **Plan a walk**. Each language has three possible pairs.
2. [POST /api/cowork](../app/api/cowork/route.ts) accepts exactly two distinct IDs from one language. A free-text prompt, an extra property, a personal archive ID or a mixed-language pair fails before a model call.
3. The server fills in two published scenes, opens an isolated conversation with [Walk with Amma](../lib/walking-agent.mjs) and reads its structured response. The agent has no built-in tools enabled. The app checks all three fields and restricts the walking cue to an authored line. It never uses the model to count steps.
4. The walker chooses whether to keep the result. The [pinned challenge](../app/companion.tsx) stores a baseline on this device. Only an increase of 500 in the saved step total opens the question. Demo steps cannot do that. A question is an invitation to record, with no automatic upload.
5. The separate [Sunday Letter](../cowork/README.md) still lets someone review an export before using Cowork. The [MCP route](../app/api/mcp/route.ts) is read-only. These are distinct from the live agent.

## Verification and limits

- The server uses the walking project's production key. The [owner setup command](../build-tools/setup-cowork.mjs) handles versioning outside the public route. Each operation has a time limit. Temporary rate limits are per running server instance.
- [Automated tests](../tests/agent.test.mjs) cover three milestones per language, WAV length, two answer ranges, response validation and rejection of repeated or mixed-language inputs.
- A browser pedometer can miss movement. Use the [20-step check](https://walk-with-amma.vercel.app/#check) before a session. Keep the screen visible. A demo, a sensor estimate and a manually imported count are different kinds of evidence.
- The first invitation is most useful when a relative can actually finish a walk, then listen in a familiar language. Native speaker review and physical two-phone walk tests remain important before broader use.
