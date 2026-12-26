import families from "./family-stories.json";
export type LocalStory = (typeof families)["hi"];
export function storyFor(code: string): LocalStory|null {
  return Object.hasOwn(families,code) ? families[code as keyof typeof families] : null;
}
export function storyById(id: string): LocalStory|null {
  return id.startsWith("home-") ? storyFor(id.slice(5)) : null;
}
export const familyStories = Object.values(families);
