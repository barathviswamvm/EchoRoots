// Ordinary fragments are shareable. Never put an invite or an imported step count
// into a navigation link. The receiving screen consumes that payload once.
export const sections = {
  together: ["together", "generations", "relay"],
  journal: ["journal", "ask", "conversation", "studio"],
  insights: ["insights", "goals", "impact", "pocket"],
};

export function sectionOf(view) {
  if (view === "future") return "walk";
  if (view === "childhood") return "journal";
  for (const [area, screens] of Object.entries(sections)) {
    if (screens.includes(view)) return area;
  }
  return view;
}

export function screenFor(hash) {
  if (hash.startsWith("#pocket=")) return "pocket";
  if (hash.startsWith("#circle=")) return "generations";
  if (hash === "#beside" || hash === "#tomorrow") return "together";
  const name = hash.slice(1);
  if (["childhood", "future", "garden", "amma"].includes(name)) return name;
  return Object.values(sections).some((items) => items.includes(name))
    ? name
    : "walk";
}
