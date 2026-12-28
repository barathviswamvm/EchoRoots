// A preference never starts tracking or pairs two devices by itself.
export const preferenceKey = "amma:walk-choice:v1";
export function preference(value) {
  return value === "beside" ? "beside" : "walk";
}
export function cleanFamilyName(s) {
  return Array.from(
    String(s || "")
      .replace(/[\p{Cc}\u202a-\u202e\u2066-\u2069]/gu, "")
      .trim(),
  )
    .slice(0, 28)
    .join("");
}
export function familyBrand(language, story, name) {
  const base = story?.mom || "Amma";
  const value = cleanFamilyName(name) || base;
  if (!story || value === base) return story?.brand || "Walk with Amma";
  if (language === "bn") return value + "র সঙ্গে হাঁটি";
  if (language === "ta") return value + " உடன் நடப்போம்";
  if (language === "ml") return value + " ഒപ്പം നടക്കാം";
  return story.brand.replace(base, () => value);
}
