# Talk as you walk

[English preview](https://walk-with-amma.vercel.app/?lang=en#workout) · [हिन्दी](https://walk-with-amma.vercel.app/?lang=hi#workout) · [தமிழ்](https://walk-with-amma.vercel.app/?lang=ta#workout)

Pick **Preview in 30s** and open **Talk as you walk**. The preview changes to normal speed while this panel is open so there is time to speak and listen. Closing it restores the accelerated preview. Simulated steps never advance the daily count.

## Try one conversation

1. Leave voice on and choose the fictional bakery story in English. Tap **How much further?** to try a coach response without granting microphone access.
2. Open **Ask by voice**, review what goes to Sarvam and tap **Start conversation**. Grant microphone permission. Wait for **Listening**.
3. Ask “Why did we take the long way?” Wait for the clip and then ask “What did we share?” The second question uses the first answer as context. Check the source, word range and original clip against **The long way home**. This preview narrator is synthetic.
4. Say “Slow down” to switch the brisk portion to an easy walk. Say “I need a break” to pause the workout and close the microphone. Tap **Resume** when ready. Saying “Stop listening” instead closes just the conversation.
5. After **Finish**, **Talk to Mira** offers a separate one-minute reflection with Sarvam Voice Agents where enabled. This requires a separate explicit start. Mira can help rehearse a new note. Mira does not speak as your relative.

For a real session, choose **Start workout** on a phone, grant motion access and keep the page visible. Start in **Coach only** or select one of your unlocked recordings with intact word timings. A locked incoming family recording cannot be selected. Set the coach language separately to ask a question in a different language from the recording. Find a safe place to stop before adjusting your phone.

## Phrases to try

| Language | Time left | Ease off | Pause | Play the selected recording |
| --- | --- | --- | --- | --- |
| English | How much further? | Slow down | I need a break | Play my story |
| हिन्दी | कितना समय बाकी है? | धीरे चलो | आराम करना है | मेरी कहानी सुनाओ |
| தமிழ் | இன்னும் எவ்வளவு நேரம்? | மெதுவாக நடக்கலாம் | ஓய்வு வேண்டும் | கதை சொல்லு |
| മലയാളം | ഇനി എത്ര സമയം? | പതുക്കെ നടക്കാം | വിശ്രമം വേണം | എന്റെ കഥ കേൾപ്പിക്കൂ |
| मराठी | आणखी किती वेळ? | हळू चालूया | विश्रांती हवी | माझी गोष्ट ऐकव |

In the Hindi bicycle sample, ask “मुझे साइकिल किसने सिखाई?” then “उन्होंने हाथ कब छोड़ा?” In the Tamil bus story, ask “அம்மா எங்கே போனாங்க?” then “அங்கே யாரைப் பார்த்தாங்க?” The on-screen commands follow the coach language. [All eleven command sets](../lib/walk-talk.mjs) include English alternatives. Phrases are matched as whole utterances. For example, “Where did you stop?” remains a question.

## Consent, audio and limits

- A command button works without the microphone. Starting the microphone sends each spoken turn to Saaras. The mic listens again after each reply and is muted during processing and playback. It closes on seven seconds of silence, three minutes, hiding the page, pausing, closing the panel, a stop command or a session error. The workout can continue after a conversation ends.
- A coach response sends a fixed cue ID and language for Bulbul speech. Remaining workout time rounds up to whole minutes. The discrete ID reveals that rounded duration. The app sends no step history to this route. The easy setting changes the spoken cues and brisk phase label while retaining the same duration.
- For a story question, the selected transcript, speaker label, source language, question and up to four answered questions with word references go to the [existing search service](../app/api/ask/route.ts). Share only with permission. [The browser](../app/walk-talk.tsx) extracts the matched audio directly from the saved WAV. It never sends the family recording to the search service or synthesizes a family answer. Unverified or missing answers produce a coach prompt to ask again.
- Live speech depends on a working connection, credentials, browser support and permission. The standard phase narration pauses while the conversation panel is open. Mira has its own disclosure because the voice service may retain call audio and transcripts.
- Test the [command and speech boundaries](../tests/walk-talk.test.mjs) with `node --test tests/walk-talk.test.mjs`. These checks cover all eleven dictionaries, stop phrases, lookalike questions and the finite Bulbul prompt list. Simulated browser tests cannot establish accuracy for a real walker outdoors.
