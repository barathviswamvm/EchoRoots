import first from "./family-stories.json";
import more from "./family-extras.json";
export type LocalStory = (typeof first)["hi"];
export const familyStories: LocalStory[] = [
  ...Object.values(first),
  ...Object.values(more),
];
const index = new Map(familyStories.map((item) => [item.id, item]));
export function storyById(id: string) {
  return index.get(id) ?? null;
}
export function storyFor(code: string) {
  return storyById("home-" + code);
}
export function queueFor(code: string) {
  return [
    storyFor(code),
    storyById("home-" + code + "-2"),
    storyById("home-" + code + "-3"),
  ].filter((s): s is LocalStory => !!s);
}
