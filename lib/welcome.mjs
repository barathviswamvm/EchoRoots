// Read the fragment before the child screens consume one-use invitations.
// Merely selecting a language is not evidence of a previous walk.
export function showFirstWalk(hash, getItem) {
  if (hash) return hash === "#welcome" || hash === "#personal";
  try {
    return ![
      "amma:welcomed",
      "amma:steps:v1",
      "amma:pair:v1",
      "amma:pace:v1",
      "amma:marathon:v1",
    ].some((key) => !!getItem(key));
  } catch {
    return true;
  }
}
