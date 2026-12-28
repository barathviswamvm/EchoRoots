import { mixedIntent } from "./mixed-walk.mjs";
import { restWords } from "./encourage-copy.mjs";
import { endCommand } from "./listening.mjs";

// Surface the same forms we accept from Saaras. The first spelling is the
// on-screen hint. Matching is whole utterance so a question about someone
// resting in a story never changes the workout.
export const chatCopy = {
  en: {
    title: "Talk as you walk",
    coach: "Coach only",
    easy: "Easy walk",
    progress:
      "How much further?|how much longer|how much time is left|how long is left|how long left|how much time left|time left|how far to go|how far left|progress",
    slow: "Slow down|let's slow down|go slower|slower|walk slower|slow it down|take it easy",
    rest: "I need a break|I'm tired|I am tired|I'm getting tired|I am getting tired|let's rest|pause|pause my workout|pause workout|take a break|rest",
    story:
      "Play my story|play a story|tell me a story|tell me something from your childhood|play the story|play story|play my recording",
    left: "Up to # minutes left.",
    last: "One minute or less to go.",
    miss: "No matching clip. Try another question.",
    reduced: "Walk gently. Rest if you need to.",
  },
  hi: {
    title: "चलते हुए बात करें",
    coach: "सिर्फ़ कोच",
    easy: "हल्की चाल",
    progress:
      "कितना समय बाकी है?|कितना बाकी है|कितना वक्त बचा है|कितना समय बचा है|कितना और चलना है|और कितना",
    slow: "धीरे चलो|धीरे चलें|धीरे चलना है|रफ़्तार कम करो",
    rest: "आराम करना है|मैं थक गई हूँ|मैं थक गया हूँ|मैं थक गया हूं|मैं थक गई हूं|थक गया|थक गई|थोड़ा आराम करें|सैर रोको",
    story: "मेरी कहानी सुनाओ|कहानी सुनाओ|कहानी चलाओ|एक कहानी सुनाओ",
    left: "अब # मिनट या उससे कम बचे हैं।",
    last: "एक मिनट या उससे कम बचा है।",
    miss: "कहानी में जवाब नहीं मिला। कुछ और पूछें।",
    reduced: "धीरे चलें। ज़रूरत हो तो आराम करें।",
  },
  ta: {
    title: "நடந்தபடி பேசலாம்",
    coach: "பயிற்சியாளர் மட்டும்",
    easy: "மெதுவான நடை",
    progress:
      "இன்னும் எவ்வளவு நேரம்?|இன்னும் எவ்வளவு நேரம் இருக்கு|இன்னும் எவ்வளவு|இன்னும் எவ்வளவு தூரம்",
    slow: "மெதுவாக நடக்கலாம்|மெதுவா நடக்கலாம்|மெதுவாக நட|வேகத்தைக் குறை",
    rest: "ஓய்வு வேண்டும்|ஓய்வு எடுக்கலாம்|எனக்கு சோர்வாக இருக்கிறது|களைப்பா இருக்கு|சோர்வாக இருக்கிறது|ஓய்வு வேணும்",
    story:
      "என் கதையை கேட்க வேண்டும்|கதை சொல்லு|கதை சொல்லுங்கள்|கதையைப் போடு|கதை கேட்கணும்|ஒரு கதை சொல்லு",
    left: "இன்னும் அதிகபட்சம் # நிமிடங்கள் உள்ளன.",
    last: "இன்னும் ஒரு நிமிடம் அல்லது அதற்கும் குறைவு.",
    miss: "கதையில் பதில் கிடைக்கவில்லை. வேறு கேள்வி கேளுங்கள்.",
    reduced: "மெதுவாக நடக்கவும். தேவைப்பட்டால் ஓய்வெடுங்கள்.",
  },
  te: {
    title: "నడుస్తూ మాట్లాడండి",
    coach: "కోచ్ మాత్రమే",
    easy: "నెమ్మది నడక",
    progress: "ఇంకా ఎంత సమయం?|ఇంకా ఎంత సేపు|ఇంకా ఎంతసేపు|ఇంకా ఎంత",
    slow: "నెమ్మదిగా నడుద్దాం|మెల్లగా నడుద్దాం|వేగం తగ్గించు",
    rest: "విశ్రాంతి కావాలి|అలసిపోయాను|కాస్త ఆగుదాం",
    story: "నా కథ వినిపించు|కథ చెప్పు|ఒక కథ చెప్పు",
    left: "ఇంకా గరిష్ఠంగా # నిమిషాలు ఉన్నాయి.",
    last: "ఒక నిమిషం లేదా అంతకంటే తక్కువ ఉంది.",
    miss: "కథలో జవాబు దొరకలేదు. మరో ప్రశ్న అడగండి.",
    reduced: "మెల్లగా నడవండి. అవసరమైతే విశ్రాంతి తీసుకోండి.",
  },
  kn: {
    title: "ನಡೆಯುತ್ತಾ ಮಾತಾಡಿ",
    coach: "ತರಬೇತುದಾರ ಮಾತ್ರ",
    easy: "ನಿಧಾನ ನಡಿಗೆ",
    progress: "ಇನ್ನೂ ಎಷ್ಟು ಸಮಯ?|ಇನ್ನೂ ಎಷ್ಟು ಹೊತ್ತು|ಇನ್ನೂ ಎಷ್ಟು",
    slow: "ನಿಧಾನವಾಗಿ ನಡೆಯೋಣ|ನಿಧಾನವಾಗಿ ನಡಿ|ವೇಗ ಕಡಿಮೆ ಮಾಡು",
    rest: "ವಿಶ್ರಾಂತಿ ಬೇಕು|ಸುಸ್ತಾಗಿದೆ|ಸ್ವಲ್ಪ ನಿಲ್ಲೋಣ",
    story: "ನನ್ನ ಕಥೆ ಹೇಳು|ಕಥೆ ಹೇಳು|ಒಂದು ಕಥೆ ಹೇಳು",
    left: "ಇನ್ನೂ ಹೆಚ್ಚೆಂದರೆ # ನಿಮಿಷ ಬಾಕಿ ಇದೆ.",
    last: "ಒಂದು ನಿಮಿಷ ಅಥವಾ ಅದಕ್ಕಿಂತ ಕಡಿಮೆ ಬಾಕಿ ಇದೆ.",
    miss: "ಕಥೆಯಲ್ಲಿ ಉತ್ತರ ಸಿಗಲಿಲ್ಲ. ಬೇರೆ ಪ್ರಶ್ನೆ ಕೇಳಿ.",
    reduced: "ನಿಧಾನವಾಗಿ ನಡೆಯಿರಿ. ಬೇಕಾದರೆ ವಿಶ್ರಾಂತಿ ಪಡೆಯಿರಿ.",
  },
  ml: {
    title: "നടക്കുമ്പോൾ സംസാരിക്കാം",
    coach: "പരിശീലകൻ മാത്രം",
    easy: "പതുക്കെയുള്ള നടത്തം",
    progress: "ഇനി എത്ര സമയം?|ഇനി എത്ര നേരം|ഇനി എത്ര",
    slow: "പതുക്കെ നടക്കാം|പതുക്കെ നടക്കൂ|വേഗം കുറയ്ക്കാം",
    rest: "വിശ്രമം വേണം|ഞാൻ ക്ഷീണിച്ചു|കുറച്ചു വിശ്രമിക്കാം",
    story: "എന്റെ കഥ കേൾപ്പിക്കൂ|കഥ പറയൂ|ഒരു കഥ പറയൂ",
    left: "ഇനി പരമാവധി # മിനിറ്റ് ബാക്കി.",
    last: "ഒരു മിനിറ്റോ അതിൽ കുറവോ ബാക്കി.",
    miss: "കഥയിൽ ഉത്തരം കിട്ടിയില്ല. മറ്റൊന്ന് ചോദിക്കൂ.",
    reduced: "പതുക്കെ നടക്കൂ. ആവശ്യമെങ്കിൽ വിശ്രമിക്കൂ.",
  },
  bn: {
    title: "হাঁটতে হাঁটতে কথা বলুন",
    coach: "শুধু কোচ",
    easy: "ধীরে হাঁটা",
    progress: "আর কত সময়?|আর কত সময় বাকি|আর কতক্ষণ|আর কত",
    slow: "আস্তে চলো|ধীরে চলো|গতি কমাও",
    rest: "বিশ্রাম চাই|আমি ক্লান্ত|একটু বিশ্রাম নিই",
    story: "আমার গল্প শোনাও|গল্প বলো|গল্প শোনাও",
    left: "আর বড়জোর # মিনিট বাকি।",
    last: "এক মিনিট বা তার কম বাকি।",
    miss: "গল্পে উত্তর মেলেনি। অন্য প্রশ্ন করুন।",
    reduced: "আস্তে হাঁটুন। দরকার হলে বিশ্রাম নিন।",
  },
  mr: {
    title: "चालता चालता बोलूया",
    coach: "फक्त प्रशिक्षक",
    easy: "हळू चाल",
    progress: "आणखी किती वेळ?|अजून किती वेळ|किती वेळ बाकी आहे|अजून किती",
    slow: "हळू चालूया|हळू चाल|वेग कमी कर",
    rest: "विश्रांती हवी|मी थकलो|मी थकले|थोडं थांबूया",
    story: "माझी गोष्ट ऐकव|गोष्ट सांग|एक गोष्ट सांग",
    left: "आणखी जास्तीत जास्त # मिनिटे बाकी आहेत.",
    last: "एक मिनिट किंवा त्याहून कमी वेळ बाकी आहे.",
    miss: "गोष्टीत उत्तर सापडले नाही. दुसरा प्रश्न विचारा.",
    reduced: "हळू चाला. गरज असेल तर विश्रांती घ्या.",
  },
  gu: {
    title: "ચાલતાં વાત કરો",
    coach: "ફક્ત કોચ",
    easy: "ધીમી ચાલ",
    progress: "હજુ કેટલો સમય?|કેટલો સમય બાકી છે|હજી કેટલો સમય|હજુ કેટલું",
    slow: "ધીમે ચાલો|ધીમે ચાલીએ|ગતિ ઓછી કરો",
    rest: "આરામ કરવો છે|હું થાકી ગયો|હું થાકી ગઈ|થોડો આરામ કરીએ",
    story: "મારી વાર્તા સંભળાવો|વાર્તા કહો|એક વાર્તા કહો",
    left: "હજુ વધુમાં વધુ # મિનિટ બાકી છે.",
    last: "એક મિનિટ કે તેથી ઓછો સમય બાકી છે.",
    miss: "વાર્તામાં જવાબ મળ્યો નથી. બીજો પ્રશ્ન પૂછો.",
    reduced: "ધીમે ચાલો. જરૂર હોય તો આરામ કરો.",
  },
  pa: {
    title: "ਤੁਰਦੇ ਹੋਏ ਗੱਲ ਕਰੋ",
    coach: "ਸਿਰਫ਼ ਕੋਚ",
    easy: "ਹੌਲੀ ਚਾਲ",
    progress: "ਹੋਰ ਕਿੰਨਾ ਸਮਾਂ?|ਕਿੰਨਾ ਸਮਾਂ ਬਾਕੀ ਹੈ|ਹੋਰ ਕਿੰਨਾ",
    slow: "ਹੌਲੀ ਤੁਰੀਏ|ਹੌਲੀ ਤੁਰੋ|ਰਫ਼ਤਾਰ ਘਟਾਓ",
    rest: "ਆਰਾਮ ਕਰਨਾ ਹੈ|ਮੈਂ ਥੱਕ ਗਿਆ|ਮੈਂ ਥੱਕ ਗਈ|ਥੋੜ੍ਹਾ ਆਰਾਮ ਕਰੀਏ",
    story: "ਮੇਰੀ ਕਹਾਣੀ ਸੁਣਾਓ|ਕਹਾਣੀ ਸੁਣਾਓ|ਇੱਕ ਕਹਾਣੀ ਸੁਣਾਓ",
    left: "ਵੱਧ ਤੋਂ ਵੱਧ # ਮਿੰਟ ਬਾਕੀ ਹਨ।",
    last: "ਇੱਕ ਮਿੰਟ ਜਾਂ ਇਸ ਤੋਂ ਘੱਟ ਸਮਾਂ ਬਾਕੀ ਹੈ।",
    miss: "ਕਹਾਣੀ ਵਿੱਚ ਜਵਾਬ ਨਹੀਂ ਮਿਲਿਆ। ਹੋਰ ਸਵਾਲ ਪੁੱਛੋ।",
    reduced: "ਹੌਲੀ ਤੁਰੋ। ਲੋੜ ਪਵੇ ਤਾਂ ਆਰਾਮ ਕਰੋ।",
  },
  or: {
    title: "ଚାଲିବା ବେଳେ କଥା ହୁଅନ୍ତୁ",
    coach: "କେବଳ ପ୍ରଶିକ୍ଷକ",
    easy: "ଧୀର ଚାଲି",
    progress: "ଆଉ କେତେ ସମୟ?|କେତେ ସମୟ ବାକି ଅଛି|ଆଉ କେତେ",
    slow: "ଧୀରେ ଚାଲିବା|ଧୀରେ ଚାଲ|ବେଗ କମାଅ",
    rest: "ବିଶ୍ରାମ ଦରକାର|ମୁଁ ଥକି ଗଲି|ଟିକେ ବିଶ୍ରାମ କରିବା",
    story: "ମୋ କାହାଣୀ ଶୁଣାଅ|କାହାଣୀ କୁହ|ଗପ କୁହ",
    left: "ଆଉ ଅତି ବେଶିରେ # ମିନିଟ୍ ବାକି ଅଛି।",
    last: "ଏକ ମିନିଟ୍ କିମ୍ବା ତାଠାରୁ କମ୍ ବାକି ଅଛି।",
    miss: "କାହାଣୀରେ ଉତ୍ତର ମିଳିଲା ନାହିଁ। ଆଉ କିଛି ପଚାରନ୍ତୁ।",
    reduced: "ଧୀରେ ଚାଲନ୍ତୁ। ଦରକାର ହେଲେ ବିଶ୍ରାମ ନିଅନ୍ତୁ।",
  },
};

export const verbs = ["progress", "slow", "rest", "story"];
export function walkCopy(lang) {
  return Object.hasOwn(chatCopy, lang) ? chatCopy[lang] : chatCopy.en;
}
function clean(value) {
  return value
    .normalize("NFC")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[\p{P}\u200C\u200D]/gu, " ")
    .trim()
    .replace(/\s+/gu, " ");
}
export function intent(text, lang) {
  const normalized = clean(text)
    .replace(/^(?:(?:hey )?(?:amma|mom|maa|माँ|मां|अम्मा|அம்மா) |please )/u, "")
    .replace(/ please$/u, "");
  if (endCommand(text, lang + "-IN") || endCommand(normalized, lang + "-IN"))
    return "end";
  const mixed = mixedIntent(text);
  if (mixed) return mixed;
  if (
    (restWords(lang).tired + "|" + restWords("en").tired)
      .split("|")
      .some((v) => clean(v) === normalized)
  )
    return "rest";
  for (const key of verbs) {
    const variants = walkCopy(lang)[key] + "|" + chatCopy.en[key];
    if (variants.split("|").some((v) => clean(v) === normalized)) return key;
  }
  return "question";
}
export function remainingId(seconds) {
  const rounded = Math.ceil(seconds / 60);
  return Number.isFinite(seconds) && rounded > 0 && rounded <= 15
    ? "left-" + rounded
    : "";
}
// No caller-supplied words or fitness readings reach speech synthesis.
export function replyText(lang, id) {
  if (
    typeof lang !== "string" ||
    !Object.hasOwn(chatCopy, lang) ||
    typeof id !== "string"
  )
    return "";
  const row = walkCopy(lang);
  if (id === "encourage") return restWords(lang).line;
  if (id === "reduced" || id === "miss") return row[id];
  if (!/^left-(?:[1-9]|1[0-5])$/.test(id)) return "";
  return id === "left-1" ? row.last : row.left.replace("#", id.slice(5));
}
