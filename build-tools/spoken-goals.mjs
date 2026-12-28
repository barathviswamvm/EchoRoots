// Run explicitly on macOS with these installed voices, ffmpeg, Node 22 and
// a deployment you control. Makes nine live calls (three with --mixed) that consume API credits.
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { performance } from "node:perf_hooks";
const origin = process.env.WALK_TEST_ORIGIN;
if (!origin) throw new Error("Set WALK_TEST_ORIGIN to your test deployment.");
const dir = mkdtempSync(join(tmpdir(), "walk-"));
const mixed = process.argv.includes("--mixed");
const tests = mixed
  ? [
      ["en", "Aman", "I’m tired today. Let’s do five hundred steps."],
      ["hi", "Lekha", "माँ, आज थोड़ा टायर्ड हूँ। Let's do five hundred steps."],
      [
        "ta",
        "Vani (Tamil (India))",
        "அம்மா, இன்னிக்கு கொஞ்சம் டயர்டா இருக்கேன். Let's do five hundred steps.",
      ],
    ]
  : [
      [
        "en",
        "Aman",
        "I want to walk three hundred and fifty steps today",
        "My goal is seven hundred and fifty steps",
        "I want to walk one thousand steps today",
      ],
      [
        "hi",
        "Lekha",
        "आज मैं तीन सौ पचास कदम चलना चाहती हूँ",
        "आज मेरा लक्ष्य सात सौ पचास कदम है",
        "आज मुझे एक हज़ार कदम चलना है",
      ],
      [
        "ta",
        "Vani (Tamil (India))",
        "இன்று முந்நூற்று ஐம்பது அடிகள் நடக்க வேண்டும்",
        "இன்று எழுநூற்று ஐம்பது அடிகள் நடக்க வேண்டும்",
        "இன்று ஆயிரம் அடிகள் நடக்க வேண்டும்",
      ],
    ];
const samples = [];
try {
  for (const [language, voice, ...phrases] of tests) {
    for (const [i, phrase] of phrases.entries()) {
      const expected = mixed ? 500 : [350, 750, 1000][i];
      const file = join(dir, "test.aiff");
      execFileSync("say", ["-v", voice, "-o", file, phrase]);
      const pcm = execFileSync("ffmpeg", [
        "-loglevel",
        "error",
        "-i",
        file,
        "-ar",
        "16000",
        "-ac",
        "1",
        "-f",
        "s16le",
        "-",
      ]);
      const h = Buffer.alloc(44);
      h.write("RIFF");
      h.writeUInt32LE(36 + pcm.length, 4);
      h.write("WAVEfmt ", 8);
      h.writeUInt32LE(16, 16);
      h.writeUInt16LE(1, 20);
      h.writeUInt16LE(1, 22);
      h.writeUInt32LE(16000, 24);
      h.writeUInt32LE(32000, 28);
      h.writeUInt16LE(2, 32);
      h.writeUInt16LE(16, 34);
      h.write("data", 36);
      h.writeUInt32LE(pcm.length, 40);
      const start = performance.now();
      const res = await fetch(
        new URL("/api/voice-goal?language=" + language, origin),
        {
          method: "POST",
          headers: {
            "x-echo-request": "story",
            "content-type": "audio/wav",
            origin,
          },
          body: Buffer.concat([h, pcm]),
          signal: AbortSignal.timeout(45000),
        },
      );
      const body = await res.json();
      const sample = {
        language,
        voice,
        phrase,
        expected,
        status: res.status,
        ms: Math.round(performance.now() - start),
        transcript: body.transcript,
        goal: body.goal,
        correct: res.ok && body.goal === expected,
      };
      samples.push(sample);
      console.error(sample);
      if (!res.ok && res.status !== 422)
        throw new Error("Unsuccessful request");
    }
  }
  console.log(
    JSON.stringify(
      {
        date: new Date().toISOString(),
        metric: mixed
          ? "Fatigue and a proposed goal, synthetic speech in a quiet digital channel"
          : "Exact spoken step goal, synthetic speech in a quiet digital channel",
        correct: samples.filter((s) => s.correct).length,
        total: samples.length,
        samples,
      },
      null,
      2,
    ),
  );
} finally {
  rmSync(dir, { recursive: true, force: true });
}
