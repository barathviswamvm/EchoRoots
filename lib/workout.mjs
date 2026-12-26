// Timings are in seconds of an active workout. Preview compresses these
// intervals in the UI only and never interacts with the daily step store.
export const durations = [5, 10, 15];
export const phases = [
  { key: "warm", name: "Warm-up", fraction: 0.2 },
  { key: "brisk", name: "Brisk walk", fraction: 0.6 },
  { key: "cool", name: "Cool-down", fraction: 0.2 },
];
export function workoutAt(minutes, seconds) {
  const total = (durations.includes(minutes) ? minutes : 10) * 60;
  const elapsed = Math.max(
    0,
    Math.min(total, Number.isFinite(seconds) ? seconds : 0),
  );
  const segment = total / 5;
  const index = elapsed < segment ? 0 : elapsed < 4 * segment ? 1 : 2;
  const until = [segment, 4 * segment, total][index];
  return {
    total,
    elapsed,
    index,
    left: Math.ceil(until - elapsed),
    done: elapsed === total,
  };
}

export function clock(seconds) {
  const whole = Math.max(0, Math.ceil(seconds));
  return [Math.floor(whole / 60), whole % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}

// Track only the browser's measured footfalls since this workout started.
// Use an empty baseline after local midnight, keeping prior session totals.
export function sessionStats(day, base) {
  const delta = (key) => Math.max(0, (day?.[key] || 0) - (base?.[key] || 0));
  return {
    steps: delta("steps"),
    movingMs: delta("movingMs"),
    intervals: delta("intervals"),
  };
}

export function sessionCadence(stats) {
  return stats.intervals > 0 &&
    stats.movingMs >= stats.intervals * 300 &&
    stats.movingMs <= stats.intervals * 1150
    ? Math.round((60000 * stats.intervals) / stats.movingMs)
    : null;
}

// One midpoint check, relative to the walker's own warm-up, never a prescribed speed.
export function paceCheck(warm, now) {
  const brisk = sessionStats(now, warm);
  const start = sessionCadence(warm),
    current = sessionCadence(brisk);
  if (warm.intervals < 10 || brisk.intervals < 10 || !start || !current)
    return "steady";
  if (current > start * 1.25) return "ease";
  return current > start ? "lift" : "steady";
}

// Fixed prompts only. No recordings, fitness readings or names go to Bulbul.
export const cues = {
  en: {
    warm: "Start gently. Let your arms swing.",
    brisk: "Pick up the pace if it feels comfortable.",
    ease: "Your pace is up. Ease off if talking feels hard.",
    steady: "Halfway there. Keep a comfortable rhythm.",
    lift: "A little quicker now. Keep breathing easily.",
    cool: "Slow your steps. Let your shoulders relax.",
    done: "Walk complete. Well done!",
  },
  ta: {
    warm: "மெதுவாகத் தொடங்குங்கள். கைகளை இயல்பாக வீசுங்கள்.",
    brisk: "வசதியாக இருந்தால் சற்று வேகமாக நடக்கலாம்.",
    ease: "வேகம் கூடியுள்ளது. பேசச் சிரமமாக இருந்தால் மெதுவாக நடக்கவும்.",
    steady: "பாதி முடிந்தது. வசதியான வேகத்தில் நடக்கவும்.",
    lift: "வேகம் சற்று கூடியுள்ளது. இயல்பாக மூச்சு விடுங்கள்.",
    cool: "மெதுவாக நடக்கவும். தோள்களைத் தளர்த்துங்கள்.",
    done: "நடை முடிந்தது. அருமை!",
  },
  hi: {
    warm: "धीरे चलना शुरू करें। हाथों को सहज रहने दें।",
    brisk: "अगर सहज लगे तो थोड़ी तेज़ चाल चलें।",
    ease: "चाल तेज़ हो गई है। बोलना मुश्किल लगे तो धीमे चलें।",
    steady: "आधा रास्ता पूरा। आराम से चलते रहें।",
    lift: "चाल थोड़ी तेज़ हुई है। आराम से साँस लें।",
    cool: "चाल धीमी करें। कंधों को ढीला छोड़ें।",
    done: "सैर पूरी हुई। शाबाश!",
  },
  te: {
    warm: "నెమ్మదిగా మొదలుపెట్టండి. చేతులు సహజంగా ఊపండి.",
    brisk: "సౌకర్యంగా ఉంటే కాస్త వేగంగా నడవండి.",
    ease: "వేగం పెరిగింది. మాట్లాడటం కష్టంగా ఉంటే వేగం తగ్గించండి.",
    steady: "సగం పూర్తయింది. హాయిగా నడుస్తూ ఉండండి.",
    lift: "వేగం కొంచెం పెరిగింది. హాయిగా శ్వాస తీసుకోండి.",
    cool: "నెమ్మదిగా నడవండి. భుజాలను వదులుగా ఉంచండి.",
    done: "నడక పూర్తయింది. శభాష్!",
  },
  kn: {
    warm: "ನಿಧಾನವಾಗಿ ಆರಂಭಿಸಿ. ಕೈಗಳನ್ನು ಸಹಜವಾಗಿ ಬೀಸಿ.",
    brisk: "ಅನುಕೂಲವಾದರೆ ಸ್ವಲ್ಪ ವೇಗವಾಗಿ ನಡೆಯಿರಿ.",
    ease: "ವೇಗ ಹೆಚ್ಚಾಗಿದೆ. ಮಾತನಾಡಲು ಕಷ್ಟವಾದರೆ ನಿಧಾನವಾಗಿ ನಡೆಯಿರಿ.",
    steady: "ಅರ್ಧ ಮುಗಿದಿದೆ. ಆರಾಮವಾಗಿ ನಡೆಯುತ್ತಿರಿ.",
    lift: "ವೇಗ ಸ್ವಲ್ಪ ಹೆಚ್ಚಾಗಿದೆ. ಆರಾಮವಾಗಿ ಉಸಿರಾಡಿ.",
    cool: "ನಿಧಾನವಾಗಿ ನಡೆಯಿರಿ. ಭುಜಗಳನ್ನು ಸಡಿಲಗೊಳಿಸಿ.",
    done: "ನಡಿಗೆ ಮುಗಿಯಿತು. ಶಭಾಷ್!",
  },
  ml: {
    warm: "പതുക്കെ തുടങ്ങൂ. കൈകൾ സ്വാഭാവികമായി വീശൂ.",
    brisk: "സൗകര്യമെങ്കിൽ അല്പം വേഗത്തിൽ നടക്കൂ.",
    ease: "വേഗം കൂടിയിട്ടുണ്ട്. സംസാരിക്കാൻ ബുദ്ധിമുട്ടാണെങ്കിൽ പതുക്കെ നടക്കൂ.",
    steady: "പകുതി കഴിഞ്ഞു. സുഖമായി നടത്തം തുടരൂ.",
    lift: "വേഗം അല്പം കൂടി. സുഖമായി ശ്വസിക്കൂ.",
    cool: "പതുക്കെ നടക്കൂ. തോളുകൾ അയച്ചു വിടൂ.",
    done: "നടത്തം പൂർത്തിയായി. മിടുക്കാണ്!",
  },
  bn: {
    warm: "ধীরে শুরু করুন। স্বাভাবিকভাবে হাত দোলান।",
    brisk: "স্বচ্ছন্দ লাগলে একটু জোরে হাঁটুন।",
    ease: "গতি বেড়েছে। কথা বলতে কষ্ট হলে ধীরে হাঁটুন।",
    steady: "অর্ধেক হয়ে গেছে। আরামে হাঁটতে থাকুন।",
    lift: "গতি একটু বেড়েছে। স্বাভাবিকভাবে শ্বাস নিন।",
    cool: "ধীরে হাঁটুন। কাঁধ শিথিল করুন।",
    done: "হাঁটা শেষ। শাবাশ!",
  },
  mr: {
    warm: "हळू सुरुवात करा. हात सहज हलू द्या.",
    brisk: "जमल्यास थोडं वेगाने चाला.",
    ease: "वेग वाढला आहे. बोलायला त्रास होत असेल तर हळू चाला.",
    steady: "अर्धं झालं. आरामात चालत राहा.",
    lift: "वेग थोडा वाढला आहे. सहज श्वास घ्या.",
    cool: "हळू चाला. खांदे सैल सोडा.",
    done: "चालणं पूर्ण झालं. शाब्बास!",
  },
  gu: {
    warm: "ધીમે શરૂ કરો. હાથ સહજ રીતે હલાવો.",
    brisk: "અનુકૂળ હોય તો થોડું ઝડપથી ચાલો.",
    ease: "ઝડપ વધી છે. બોલવામાં તકલીફ થાય તો ધીમા પડો.",
    steady: "અડધું પૂરું થયું. આરામથી ચાલતા રહો.",
    lift: "ઝડપ થોડી વધી છે. આરામથી શ્વાસ લો.",
    cool: "ધીમે ચાલો. ખભા ઢીલા મૂકો.",
    done: "ચાલવાનું પૂરું થયું. શાબાશ!",
  },
  pa: {
    warm: "ਹੌਲੀ ਸ਼ੁਰੂ ਕਰੋ। ਬਾਹਾਂ ਕੁਦਰਤੀ ਢੰਗ ਨਾਲ ਹਿਲਾਓ।",
    brisk: "ਜੇ ਸੌਖਾ ਲੱਗੇ ਤਾਂ ਥੋੜ੍ਹਾ ਤੇਜ਼ ਚੱਲੋ।",
    ease: "ਰਫ਼ਤਾਰ ਵਧੀ ਹੈ। ਬੋਲਣਾ ਔਖਾ ਲੱਗੇ ਤਾਂ ਹੌਲੀ ਚੱਲੋ।",
    steady: "ਅੱਧਾ ਹੋ ਗਿਆ। ਆਰਾਮ ਨਾਲ ਚੱਲਦੇ ਰਹੋ।",
    lift: "ਰਫ਼ਤਾਰ ਥੋੜ੍ਹੀ ਵਧੀ ਹੈ। ਆਰਾਮ ਨਾਲ ਸਾਹ ਲਓ।",
    cool: "ਹੌਲੀ ਚੱਲੋ। ਮੋਢੇ ਢਿੱਲੇ ਛੱਡੋ।",
    done: "ਸੈਰ ਪੂਰੀ ਹੋਈ। ਸ਼ਾਬਾਸ਼!",
  },
  or: {
    warm: "ଧୀରେ ଆରମ୍ଭ କରନ୍ତୁ। ହାତ ସ୍ୱାଭାବିକ ଭାବେ ହଲାନ୍ତୁ।",
    brisk: "ସୁବିଧା ଲାଗିଲେ ଟିକେ ଜୋରରେ ଚାଲନ୍ତୁ।",
    ease: "ବେଗ ବଢ଼ିଛି। କଥା କହିବା କଷ୍ଟ ହେଲେ ଧୀରେ ଚାଲନ୍ତୁ।",
    steady: "ଅଧା ସରିଛି। ଆରାମରେ ଚାଲନ୍ତୁ।",
    lift: "ବେଗ ଟିକେ ବଢ଼ିଛି। ସହଜରେ ଶ୍ୱାସ ନିଅନ୍ତୁ।",
    cool: "ଧୀରେ ଚାଲନ୍ତୁ। କାନ୍ଧ ହାଲୁକା ରଖନ୍ତୁ।",
    done: "ଚାଲିବା ସରିଲା। ସାବାସ!",
  },
};

export function workoutCue(language, cue) {
  if (
    typeof language !== "string" ||
    typeof cue !== "string" ||
    !Object.hasOwn(cues, language) ||
    !Object.hasOwn(cues[language], cue)
  )
    return "";
  return cues[language][cue];
}
