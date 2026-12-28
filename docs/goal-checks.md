# How we test a walking goal

## The last step before halfway

[Run the boundary check](../build-tools/verify-halfway.mjs) with `node build-tools/verify-halfway.mjs` from the project root on Node 22. One sender leaves a note at 175 of 350. For every integer goal from 50 to 50,000, the receiver must wait until the eligible date and the first whole step at or beyond half the goal. For 351 steps that means 176.

[The recorded run](halfway-benchmark.json) covers 49,951 goals and checks both numbers in 549,461 confirmation strings across 11 languages. It checks text and the unlock rule. It does not measure a pedometer or evaluate pronunciation.

## What happened to 350?

The [initial speech run](spoken-goals.json) sent nine synthetic requests to the live walking app. English, Hindi and Tamil each had targets of 350, 750 and 1,000 steps. Eight returned the intended number. In the ninth, Saaras transcribed “आज मैं 350 कदम चलना चाहती हूँ।” correctly, but the goal interpreter returned no number.

We added a narrowly matched Hindi first-person pattern for both चाहती and चाहता, kept explicit user review, and [tested](../tests/voice-goal.test.mjs) a negation and a choice of two numbers as well. The original run remains available. This small test used clean digital audio. It cannot establish accuracy for speakers outdoors.

The [second live run](spoken-goals-repeat.json) got the 350-step phrase right. It also exposed an inconsistent result for “आज मेरा लक्ष्य 750 कदम है।” The same transcript returned 750 in the first run and no goal in the second. Both runs scored 8/9. We now handle that specific pattern locally as well, including Devanagari numerals. The person walking still reviews the goal before saving.

The [third live run](spoken-goals-verified.json) on [the updated interpreter](https://github.com/barathviswamvm/EchoRoots/commit/5a96839a51c2f386476d566df897a5c8560c1f26) returned all nine intended goals. These are repeat checks on known phrases. They do not estimate accuracy on new speakers, dialects or street noise.

Run `node --test tests/voice-goal.test.mjs` offline. For a fresh speech run on macOS with Aman, Lekha and Vani installed and ffmpeg available, set `WALK_TEST_ORIGIN` to a deployment you own and run `node build-tools/spoken-goals.mjs`. This makes nine metered requests. The temporary audio is deleted after the run.

## Combining languages

The [initial synthetic run](mixed-before.json) on the previous release used an English control, a Hindi-English request and a Tamil-English request. All three asked to pause for fatigue and proposed 500 steps. The transcripts contained the number, but the old voice-goal endpoint returned no candidate in all three cases.

The [command interpreter](../lib/mixed-walk.mjs) now matches the whole request, including common spellings of “let’s do” in different scripts. [Regression tests](../tests/outdoor.test.mjs) replay the observed transcripts, vary the count and include ambiguous or negated commands. The preview can pause without storing a change. A valid goal on a real walk requires confirmation.

To repeat the three metered requests on the same macOS setup, set `WALK_TEST_ORIGIN` to your own deployment and run `node build-tools/spoken-goals.mjs --mixed`. This checks transcription and extraction of the proposed number. Pause, microphone state and manual confirmation are tested separately in browser simulations. Recognition of unfamiliar phrasing or outdoor speech can vary.

The [repeat on the live release](mixed-after.json) returned 500 for all three synthetic recordings. This comparison uses the same prompts as the initial run.

## Checking spoken numbers

A [further nine-command run](english-cardinal-check.json) scored 8/9. “My goal is seven hundred and fifty steps” was transcribed correctly but the model proposed 575. We added a [local English number parser](../lib/spoken-cardinal.mjs) for explicit step requests and a separate check when a model quotes a written-out number. A quoted number that disagrees with the proposed goal is rejected. [Tests](../tests/voice-goal.test.mjs) cover 575 versus 750, hundreds, thousands, invalid ranges and an inconsistent model answer. Always check the proposed number before saving.
