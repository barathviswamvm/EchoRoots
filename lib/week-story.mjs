import { reportFacts, postcardFacts } from "./family-report.mjs";

// No partner step counts, identity or preceding week's dates enter a film.
export function weekStory(view, days, demo) {
  const facts = reportFacts(view, days, demo);
  return {
    ...postcardFacts(view, demo),
    total: facts.points.reduce((sum, n) => sum + (n ?? 0), 0),
    points: facts.points,
    after: facts.after,
    peak: facts.best?.i ?? null,
  };
}

// Never include an untimed transcript beyond the selected audio excerpt.
export function excerpt(note) {
  return (note?.words || [])
    .filter(
      ({ start, end, text }) =>
        Number.isFinite(start) &&
        start >= 0 &&
        Number.isFinite(end) &&
        end > start &&
        end <= 10 &&
        typeof text === "string" &&
        text.trim().length > 0,
    )
    .map(({ start, end, text }) => ({ start, end, text }));
}
