// The microphone is sampled every 50 ms. Require sustained voice activity
// before treating a pause as the end of a question.
export function detectPause() {
  let voiced = 0,
    lastSound = 0;
  return (elapsed, rms) => {
    if (rms > 0.012) {
      voiced++;
      lastSound = elapsed;
    }
    if (voiced < 3) return elapsed >= 7000 ? "quiet" : "listen";
    return elapsed - lastSound >= 1450 || elapsed >= 20000
      ? "finish"
      : "listen";
  };
}

// The first phrase is the one we teach next to the microphone. Other
// entries cover polite forms and common speech recognition spellings.
const commands = new Map([
  ["en-IN", ["stop"]],
  [
    "hi-IN",
    [
      "रुको",
      "रुकिए",
      "रुक जाओ",
      "बस",
      "बंद करो",
      "सुनना बंद करो",
      "बातचीत बंद करो",
      "बातचीत खत्म करो",
      "स्टॉप",
    ],
  ],
  [
    "ta-IN",
    ["நிறுத்து", "நிறுத்துங்க", "நிறுத்துங்கள்", "போதும்", "உரையாடலை நிறுத்து", "ஸ்டாப்"],
  ],
  ["te-IN", ["ఆపండి", "ఆపు", "చాలు", "వినడం ఆపు", "స్టాప్"]],
  ["kn-IN", ["ನಿಲ್ಲಿಸಿ", "ನಿಲ್ಲಿಸು", "ಸಾಕು", "ಮಾತು ನಿಲ್ಲಿಸಿ", "ಸ್ಟಾಪ್"]],
  ["ml-IN", ["നിർത്തൂ", "നിർത്തു", "നിർത്തുക", "മതി", "സ്റ്റോപ്പ്"]],
  ["bn-IN", ["থামো", "থামুন", "বন্ধ করো", "শোনা বন্ধ করো", "স্টপ"]],
  ["pa-IN", ["ਰੁਕੋ", "ਰੁਕ ਜਾਓ", "ਬੱਸ", "ਬੰਦ ਕਰੋ", "ਸਟਾਪ"]],
  ["or-IN", ["ଅଟକନ୍ତୁ", "ରୁହ", "ରୁହନ୍ତୁ", "ବନ୍ଦ କର", "ବନ୍ଦ କରନ୍ତୁ", "ଷ୍ଟପ୍"]],
  ["gu-IN", ["રોકો", "બસ", "બંધ કરો", "સાંભળવાનું બંધ કરો", "સ્ટોપ"]],
  ["mr-IN", ["थांबा", "थांब", "पुरे", "बंद करा", "ऐकणं थांबवा", "स्टॉप"]],
]);

export function stopPhrase(locale) {
  return commands.get(locale)?.[0] || "stop";
}

// The guidance follows the interface, the phrase follows the selected mic.
export function listeningHint(language, locale) {
  const word = "“" + stopPhrase(locale) + "”";
  switch (language) {
    case "hi":
      return `हर जवाब के बाद माइक फिर सुनता है। रोकने के लिए ${word} कहें या “बातचीत खत्म करें” पर टैप करें। 7 सेकंड की चुप्पी या 3 मिनट बाद माइक बंद हो जाता है।`;
    case "ta":
      return `ஒவ்வொரு பதிலுக்குப் பிறகும் மைக் மீண்டும் கேட்கும். முடிக்க ${word} என்று சொல்லுங்கள் அல்லது முடிக்கும் பொத்தானைத் தட்டுங்கள். 7 வினாடி மௌனத்திற்குப் பிறகு அல்லது 3 நிமிடங்களில் மைக் அணையும்.`;
    case "te":
      return `ప్రతి సమాధానం తర్వాత మైక్ మళ్లీ వింటుంది. ముగించడానికి ${word} అనండి లేదా ముగింపు బటన్ నొక్కండి. 7 సెకన్లు మౌనంగా ఉంటే లేదా 3 నిమిషాల తర్వాత మైక్ ఆగుతుంది.`;
    case "kn":
      return `ಪ್ರತಿ ಉತ್ತರದ ಬಳಿಕ ಮೈಕ್ ಮತ್ತೆ ಕೇಳುತ್ತದೆ. ಮುಗಿಸಲು ${word} ಎಂದು ಹೇಳಿ ಅಥವಾ ಮುಗಿಸುವ ಗುಂಡಿ ಒತ್ತಿ. 7 ಸೆಕೆಂಡು ಮೌನದ ಬಳಿಕ ಅಥವಾ 3 ನಿಮಿಷಗಳ ಬಳಿಕ ಮೈಕ್ ನಿಲ್ಲುತ್ತದೆ.`;
    case "ml":
      return `ഓരോ മറുപടിക്കും ശേഷം മൈക്ക് വീണ്ടും കേൾക്കും. അവസാനിപ്പിക്കാൻ ${word} എന്നു പറയുകയോ അവസാനിപ്പിക്കാനുള്ള ബട്ടൺ അമർത്തുകയോ ചെയ്യൂ. 7 സെക്കൻഡ് നിശ്ശബ്ദതയ്ക്കു ശേഷമോ 3 മിനിറ്റ് കഴിഞ്ഞോ മൈക്ക് നിൽക്കും.`;
    case "bn":
      return `প্রতিটি উত্তরের পর মাইক আবার শোনে। শেষ করতে ${word} বলুন বা শেষ করার বোতাম টিপুন। 7 সেকেন্ড চুপ থাকলে বা 3 মিনিট পরে মাইক বন্ধ হবে।`;
    case "pa":
      return `ਹਰ ਜਵਾਬ ਮਗਰੋਂ ਮਾਈਕ ਫਿਰ ਸੁਣਦਾ ਹੈ। ਖ਼ਤਮ ਕਰਨ ਲਈ ${word} ਕਹੋ ਜਾਂ ਸਮਾਪਤੀ ਦਾ ਬਟਨ ਦਬਾਓ। 7 ਸਕਿੰਟ ਦੀ ਚੁੱਪ ਜਾਂ 3 ਮਿੰਟ ਬਾਅਦ ਮਾਈਕ ਬੰਦ ਹੋ ਜਾਂਦਾ ਹੈ।`;
    case "or":
      return `ପ୍ରତି ଉତ୍ତର ପରେ ମାଇକ୍ ପୁଣି ଶୁଣେ। ଶେଷ କରିବାକୁ ${word} କୁହନ୍ତୁ କିମ୍ବା ଶେଷ କରିବା ବଟନ୍ ଦବାନ୍ତୁ। 7 ସେକେଣ୍ଡ ଚୁପ୍ ରହିଲେ ବା 3 ମିନିଟ୍ ପରେ ମାଇକ୍ ବନ୍ଦ ହୁଏ।`;
    case "gu":
      return `દરેક જવાબ પછી માઇક ફરી સાંભળે છે. પૂરું કરવા ${word} કહો અથવા સમાપ્ત કરવાનું બટન દબાવો. 7 સેકન્ડના મૌન પછી અથવા 3 મિનિટ પછી માઇક બંધ થાય છે.`;
    case "mr":
      return `प्रत्येक उत्तरानंतर माइक पुन्हा ऐकतो. संपवण्यासाठी ${word} म्हणा किंवा संभाषण संपवण्याचे बटण दाबा. 7 सेकंद शांत राहिल्यावर किंवा 3 मिनिटांनी माइक बंद होतो.`;
    default:
      return `After each answer, the mic listens again. Tap End conversation or say ${word}. Ends after 7 quiet seconds or 3 minutes.`;
  }
}

// Match whole commands so a question such as "Where did they stop?" is safe.
export function endCommand(text, locale = "en-IN") {
  const command = text
    .normalize("NFC")
    .toLowerCase()
    .replace(/’/g, "'")
    .replace(/[,।॥.!?…]/gu, " ")
    .trim()
    .replace(/\s+/g, " ");
  return (
    /^(?:please )?(?:stop|cancel|stop listening|end (?:the )?conversation|goodbye|that's all)(?: please)?$/.test(
      command,
    ) ||
    commands
      .get(locale)
      ?.some((phrase) => phrase.normalize("NFC") === command) === true
  );
}
