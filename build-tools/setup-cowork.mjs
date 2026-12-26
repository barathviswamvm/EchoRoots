// Run once as the project owner. This is never called by the public route.
import { spec, request, existing } from "../lib/walking-agent.mjs";
let agent = await existing();
if (!agent) {
  agent = await request("/v2/agents", spec);
  console.log("Created Walk with Amma");
} else if (!agent.liveVersion && agent.instructions !== spec.instructions) {
  throw Error("Review the existing draft before deploying");
}
const upgrade = process.argv.includes("--update-settings");
if (upgrade) {
  await request(
    "/v1/agents/" + encodeURIComponent(agent.id) + "/settings",
    spec.settings,
    undefined,
    "PUT",
  );
}
if (!agent.liveVersion || upgrade) {
  const base = "/v2/agents/" + encodeURIComponent(agent.id);
  try {
    await request(base + "/versions", {
      note: "Walk with Amma • fictional story pairs only",
    });
  } catch (e) {
    if (e.message !== "Cowork HTTP 409") throw e;
  }
  await request(base + "/deploy", {});
}
if (!(await existing())?.liveVersion) throw Error("No live version");
console.log("Confirmed live Walk with Amma agent");
