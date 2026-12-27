// Two published scenes and, only in weekly planning, an opt-in active-day count.
export const name = "Walk with Amma";
const builtin_tools = Object.fromEntries(
  [
    "web_search",
    "clarify",
    "sandbox",
    "code_mode",
    "todo",
    "schedules",
    "subagents",
  ].map((tool) => [tool, false]),
);
export const spec = {
  name,
  instructions: `You are the walking editor of Walk with Amma. Receive two fictional stories, A and B, and a language. Write only in that language, in its own script. Make a tiny walking challenge that connects a specific detail of A to a specific detail of B. Write a short poetic title, a one-sentence invitation to notice a familiar sight or sound on an ordinary walk, and one specific question to ask a relative after the walk about a related memory. Use natural, simple speech. Never impersonate anyone. Do not prescribe effort, distances, routes or medical advice. No numbers, screens, photos, links, or instructions to cross roads. Return only a JSON object with exactly three strings: {"title":"at most six words","notice":"a concrete sensory cue","question":"one personal question?"}.`,
  settings: {
    version: 1,
    model: "sarvam-105b",
    reasoning: "none",
    temperature: 0.25,
    max_output_tokens: 3000,
    output_schema: {
      type: "object",
      required: ["title", "notice", "question"],
      properties: {
        title: { type: "string", maxLength: 100 },
        notice: { type: "string", maxLength: 320 },
        question: { type: "string", maxLength: 320 },
      },
      additionalProperties: false,
    },
    limits: {
      max_turns: 2,
      max_tool_calls_per_turn: 1,
      max_tokens_per_turn: 24000,
    },
    builtin_tools,
  },
};

export async function request(
  path,
  body,
  signal = AbortSignal.timeout(15000),
  method = body ? "POST" : "GET",
) {
  const token = process.env.SARVAM_API_KEY?.trim();
  if (!token) throw Error("Missing Sarvam key");
  const res = await fetch("https://chat.sarvamclaw.sarvam.ai" + path, {
    method,
    redirect: "error",
    cache: "no-store",
    signal,
    headers: {
      Authorization: "Bearer " + token,
      "X-Panja-Origin": "managed_agents",
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw Error("Cowork HTTP " + res.status);
  return res.json();
}

export async function existing(signal) {
  const { data } = await request("/v2/agents?limit=100", undefined, signal);
  const matches = data.filter((agent) => agent.name === name);
  if (matches.length > 1) throw Error("Duplicate agent name");
  return matches[0];
}
const scripts = {
  en: /[A-Za-z]/u,
  hi: /\p{Script=Devanagari}/u,
  mr: /\p{Script=Devanagari}/u,
  ta: /\p{Script=Tamil}/u,
  te: /\p{Script=Telugu}/u,
  kn: /\p{Script=Kannada}/u,
  ml: /\p{Script=Malayalam}/u,
  pa: /\p{Script=Gurmukhi}/u,
  gu: /\p{Script=Gujarati}/u,
  or: /\p{Script=Oriya}/u,
  bn: /\p{Script=Bengali}/u,
};
export function checkCard(text, language) {
  const result = JSON.parse(
    text.replace(/^\s*```(?:json)?\s*|\s*```\s*$/gi, ""),
  );
  if (
    !result ||
    Object.keys(result).length !== 3 ||
    !Object.hasOwn(scripts, language)
  )
    throw Error("Invalid card");
  for (const key of ["title", "notice", "question"]) {
    const value = result[key];
    if (
      typeof value !== "string" ||
      !scripts[language].test(value) ||
      value.length > (key === "title" ? 100 : 320) ||
      /[<>\p{Cc}\p{N}]|https?:|www\./iu.test(value)
    )
      throw Error("Unexpected text");
  }
  return result;
}
let live;
export async function createWalk(a, b, language, activeDays) {
  if (!a || !b || a.id === b.id || a.code !== b.code)
    throw Error("Select two different stories");
  const signal = AbortSignal.timeout(47000);
  if (!live) {
    const agent = await existing(signal);
    if (!agent?.liveVersion) throw Error("Deploy the walking agent first");
    live = agent.id;
  }
  const post = (path, payload) => request(path, payload, signal);
  const { id } = await post("/v1/conversations", { agentId: live });
  const scene = (s) => ({
    text: s.words.map((w) => w.text).join(" "),
    cue: s.notice,
  });
  const text = JSON.stringify({
    language,
    ...(Number.isInteger(activeDays)
      ? {
          activeDays,
          weeklyPrompt:
            activeDays < 4
              ? "Welcome someone building a routine. Ask about a first experience with the detail from B. Use the cue from A."
              : "Help a regular walker see something familiar anew. Ask what changed over time in the memory from B. Use the cue from A.",
        }
      : {}),
    A: scene(a),
    B: scene(b),
    task: "Choose one of the two cues to guide the walk. Copy the chosen cue literally as notice. For the question, ask the walker about their own experience of a detail from the other scene. Write a short title. Do not retell either story. Do not mix up facts.",
  });
  const { responseId } = await post("/v1/responses", {
    id,
    stream: false,
    message: {
      role: "user",
      id: crypto.randomUUID(),
      parts: [{ type: "text", text }],
    },
  });
  const base =
    "/v1/conversations/" +
    encodeURIComponent(id) +
    "/responses/" +
    encodeURIComponent(responseId);
  for (let poll = 0; poll < 32; poll++) {
    await new Promise((resolve) => setTimeout(resolve, poll < 4 ? 500 : 1400));
    const { status } = await post(base + "/status");
    if (status === "completed") {
      const { structuredOutput, output } = await post(base);
      if (structuredOutput) {
        const card = checkCard(JSON.stringify(structuredOutput), a.code);
        // Only an authored, localised cue can direct a person on a walk.
        return {
          ...card,
          notice: card.notice === b.notice ? b.notice : a.notice,
        };
      }
      const reply = output
        .filter((m) => m.role === "assistant")
        .flatMap((m) => m.parts || [])
        .filter((p) => p.type === "text")
        .map((p) => p.text)
        .join("");
      const card = checkCard(reply, a.code);
      return {
        ...card,
        notice: card.notice === b.notice ? b.notice : a.notice,
      };
    }
    if (!["queued", "in_progress", "pending"].includes(status))
      throw Error("Agent could not finish");
  }
  throw Error("Timed out");
}
