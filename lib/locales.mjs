// The archive and HTML use "or". Dictate also uses or-IN, while other REST APIs use od-IN.
export const languages = [
  ["ta-IN", "Tamil"],
  ["mixed", "Tamil + English"],
  ["en-IN", "English"],
  ["hi-IN", "Hindi"],
  ["te-IN", "Telugu"],
  ["kn-IN", "Kannada"],
  ["ml-IN", "Malayalam"],
  ["bn-IN", "Bengali"],
  ["pa-IN", "Punjabi"],
  ["or-IN", "Odia"],
  ["gu-IN", "Gujarati"],
  ["mr-IN", "Marathi"],
];
export const supported = (locale) =>
  languages.some(([code]) => code === locale);
export const nameOf = (locale) =>
  languages.find(([code]) => code === locale)?.[1] || "Other";
export const speechCode = (locale) =>
  locale === "mixed" ? "ta-IN" : locale === "or-IN" ? "od-IN" : locale;
export const htmlLanguage = (locale) =>
  locale === "mixed" ? "ta" : locale === "other" ? "und" : locale.split("-")[0];
