// Stateless MCP over Streamable HTTP. Tools have no account context, network
// access or persistence. This module also runs directly in node:test.
import { z } from "zod";
import { challengeTarget, fitnessWeek, maximum, minimum } from "./fitness.mjs";
import { goal, interval, recentWeek } from "./walk.mjs";
import { phases, workoutAt, workoutCue } from "./workout.mjs";
import { brief, options, packet } from "./sunday.mjs";
import { inspectSample } from "./letter-proof.mjs";
import sample from "./sample-week.json" with { type: "json" };
import saved from "./sample-letter.json" with { type: "json" };

const daily = z.array(z.int().min(0).max(200000)).length(7);
const language = z.enum(options.map(([, name]) => name));
const compareSchema = z.strictObject({
  previous: daily.describe(
    "Seven completed days before the current week, oldest first.",
  ),
  current: daily.describe(
    "Latest seven completed days, oldest first. Use 0 for days with no recorded steps.",
  ),
  language: language
    .optional()
    .describe("Language for the workout cues. Defaults to English."),
  dailyGoal: z.int().min(minimum).max(maximum).optional(),
  restDay: z
    .boolean()
    .optional()
    .describe("True to skip the next walk proposal."),
  minutes: z
    .literal([5, 10, 15])
    .optional()
    .describe("Preferred guided walk length. Defaults to 5 minutes."),
});

function compare({
  previous,
  current,
  language = "English",
  dailyGoal = goal,
  restDay = false,
  minutes = 5,
}) {
  // These dates only index consecutive slots for the production calendar
  // helpers. Never infer the walker's dates or time zone from the server.
  const slots = [...recentWeek("2024-01-07"), ...recentWeek("2024-01-14")];
  const days = Object.fromEntries(
    [...previous, ...current].map((steps, i) => [slots[i], { steps }]),
  );
  const week = fitnessWeek(days, slots[13]);
  const target = challengeTarget(days, "2024-01-15", dailyGoal, restDay);
  const [locale] = options.find(([, name]) => name === language);
  const change = week.total - week.previous;
  const active = current.filter((n) => n > 0).length;
  let elapsed = 0;
  return {
    previousSteps: week.previous,
    currentSteps: week.total,
    changeSteps: change,
    changePercent: week.previous
      ? Math.round((1000 * change) / week.previous) / 10
      : null,
    trend: change > 0 ? "up" : change < 0 ? "down" : "level",
    currentWeek: {
      daysWithRecordedSteps: active,
      daysAtDailyGoal: current.filter((n) => n >= dailyGoal).length,
      dailyGoal,
      daysWith500Steps: week.flowerCount,
      enoughDaysForMedian: active >= 3,
    },
    restDay,
    nextWalk: target && {
      optionalStepTarget: target.steps,
      referenceSteps: target.usual,
      basis:
        target.usual === null
          ? "Under three active days. Use the 500-step starting point, capped at the daily goal."
          : "Median active day rounded to 50 steps, plus 50, capped at the daily goal.",
      minutes,
      language,
      phases: phases.map(({ key, name }) => {
        const seconds = workoutAt(minutes, elapsed).left;
        elapsed += seconds;
        return { name, seconds, cue: workoutCue(locale, key) };
      }),
      guidance:
        "The time and step suggestions are independent. Choose either, or rest.",
    },
  };
}

// Accept aggregate-only packets on the public endpoint. The only excerpts
// returned by a tool are the two fixed fictional ones bundled with the app.
const sundaySchema = z.strictObject({
  packet: z
    .strictObject({
      format: z.literal("amma-week-1"),
      week: z.iso.date().describe("Week ending, YYYY-MM-DD"),
      language,
      steps: z.int().min(0).max(1400000),
      flowers: z.int().min(0).max(7),
      excerpts: z
        .array(z.string())
        .max(0)
        .describe("Leave empty. Do not send personal stories."),
    })
    .optional()
    .describe(
      "A totals-only app export. Omit for the fictional example with a saved importable reply.",
    ),
});
function prepare({ packet: source }) {
  const open = "https://walk-with-amma.vercel.app/#sunday";
  if (!source) {
    const { input, request, reply, challenge } = inspectSample(sample, saved);
    return {
      mode: "fictional-sample",
      packet: input,
      skillRequest: request,
      savedReply: reply,
      challenge,
      open,
      import:
        "Choose Try the sample in Cowork, paste only savedReply as JSON, then Preview letter. This is a saved reply.",
    };
  }
  const input = packet(source);
  return {
    mode: "totals-only",
    packet: input,
    skillRequest: brief(input),
    open,
    newSteps: interval,
    instructions:
      "Use the amma-sunday-letter skill only on this packet. Keep the reflection in the requested language and grounded in returning to the walk. Do not invent memories or health claims. Do not open files, use other tools or contact anyone.",
    replyFormat: {
      format: "amma-letter-1",
      week: input.week,
      letter: "Reflection in two paragraphs, up to 700 characters",
      question: "One open family question, up to 150 characters",
      notice: "A gentle sensory cue, up to 140 characters",
    },
    import:
      "Return only the completed reply JSON. The walker previews it against the matching app week. The app keeps the original totals.",
  };
}

const tools = [
  {
    name: "compare_walk_weeks",
    description:
      "Compare two completed seven-day step logs. Check if there are enough active days for a median-based suggestion and get a guided walk in the chosen language, or opt for rest. No medical assessment.",
    schema: compareSchema,
    run: compare,
  },
  {
    name: "prepare_sunday_walk",
    description:
      "Prepare a Walk with Amma Sunday Letter from an aggregate-only exported packet. Pass {} for a fictional sample with an importable saved letter and its 500-step reflection. No private stories or audio.",
    schema: sundaySchema,
    run: prepare,
  },
];
const catalog = tools.map(({ name, description, schema }) => ({
  name,
  description,
  inputSchema: z.toJSONSchema(schema),
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false,
  },
}));

const serverInfo = { name: "walk-with-amma", version: "1.0.0" };
const modern = "2026-07-28";
const legacy = ["2025-11-25", "2025-06-18", "2025-03-26"];
const supported = [modern, ...legacy];
const json = (data, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
const error = (id, code, message, status = 400, data) =>
  json({ jsonrpc: "2.0", id, error: { code, message, data } }, status);
const object = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const limit = 16384;

async function parse(request) {
  const reader = request.body?.getReader();
  if (!reader) throw new SyntaxError();
  const bytes = new Uint8Array(limit);
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (size + value.length > limit) {
      await reader.cancel();
      throw new RangeError();
    }
    bytes.set(value, size);
    size += value.length;
  }
  return JSON.parse(
    new TextDecoder("utf-8", { fatal: true }).decode(bytes.subarray(0, size)),
  );
}

function headerName(value) {
  const encoded = value?.match(/^=\?base64\?([A-Za-z0-9+/]+=*)\?=$/);
  if (!encoded) return value;
  const bytes = Buffer.from(encoded[1], "base64");
  return bytes.toString("base64") === encoded[1]
    ? bytes.toString("utf8")
    : null;
}

export async function walkMcp(request) {
  const headers = request.headers;
  const origin = headers.get("origin");
  if (
    origin !== null &&
    ![
      "https://walk-with-amma.vercel.app",
      "https://indus.sarvam.ai",
      "https://chat.sarvamclaw.sarvam.ai",
    ].includes(origin) &&
    !(
      origin === new URL(request.url).origin &&
      /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)
    )
  ) {
    return new Response(null, { status: 403 });
  }
  if (request.method !== "POST")
    return new Response(null, { status: 405, headers: { Allow: "POST" } });
  if (
    headers.get("content-type")?.split(";")[0].trim().toLowerCase() !==
    "application/json"
  ) {
    return error(null, -32600, "Expected application/json", 415);
  }
  let msg;
  try {
    msg = await parse(request);
  } catch (e) {
    return e instanceof RangeError
      ? error(null, -32600, "Request too large", 413)
      : error(null, -32700, "Parse error");
  }
  if (
    !object(msg) ||
    msg.jsonrpc !== "2.0" ||
    typeof msg.method !== "string" ||
    !msg.method ||
    ("id" in msg && typeof msg.id !== "string" && !Number.isSafeInteger(msg.id))
  ) {
    return error(null, -32600, "Invalid request");
  }
  const { id, method, params = {} } = msg;
  if (!object(params)) return error(id, -32602, "Invalid params");
  const version = headers.get("mcp-protocol-version");
  const meta = params._meta;
  const declared = meta?.["io.modelcontextprotocol/protocolVersion"];
  if (version !== null && !supported.includes(version)) {
    return error(id, -32022, "Unsupported protocol version", 400, {
      supported,
      requested: version,
    });
  }
  const current = version === modern;
  if (current || declared !== undefined) {
    if (
      current &&
      (typeof declared !== "string" ||
        !object(meta?.["io.modelcontextprotocol/clientCapabilities"]))
    ) {
      return error(id, -32602, "Missing request metadata");
    }
    if (
      declared !== version ||
      headers.get("mcp-method") !== method ||
      (method === "tools/call" &&
        headerName(headers.get("mcp-name")) !== params.name)
    ) {
      return error(id, -32020, "Header mismatch");
    }
  }
  if (id === undefined) {
    return method.startsWith("notifications/")
      ? new Response(null, { status: 202 })
      : new Response(null, { status: 400 });
  }
  const ok = (result) =>
    json({
      jsonrpc: "2.0",
      id,
      result: current
        ? {
            resultType: "complete",
            _meta: { "io.modelcontextprotocol/serverInfo": serverInfo },
            ...result,
          }
        : result,
    });
  if (method === "server/discover" && current) {
    return ok({ supportedVersions: supported, capabilities: { tools: {} } });
  }
  if (method === "initialize" && !current) {
    const { protocolVersion, clientInfo, capabilities } = params;
    if (
      !object(capabilities) ||
      typeof protocolVersion !== "string" ||
      typeof clientInfo?.name !== "string" ||
      typeof clientInfo.version !== "string"
    )
      return error(id, -32602, "Invalid initialization");
    return ok({
      protocolVersion: legacy.includes(protocolVersion)
        ? protocolVersion
        : legacy[0],
      serverInfo,
      capabilities: { tools: { listChanged: false } },
    });
  }
  if (method === "ping") return ok({});
  if (method === "tools/list") {
    if ("cursor" in params) return error(id, -32602, "Unknown cursor");
    return ok({ tools: catalog });
  }
  if (method !== "tools/call")
    return error(id, -32601, "Method not found", current ? 404 : 200);
  const tool = tools.find((t) => t.name === params.name);
  if (!tool) return error(id, -32602, "Unknown tool", current ? 400 : 200);
  const input = tool.schema.safeParse(
    params.arguments === undefined ? {} : params.arguments,
  );
  if (!input.success)
    return ok({
      isError: true,
      content: [
        {
          type: "text",
          text: "Invalid tool arguments. Check tools/list for the exact fields and limits. Send only step totals, never personal stories.",
        },
      ],
    });
  const result = tool.run(input.data);
  return ok({
    isError: false,
    structuredContent: result,
    content: [{ type: "text", text: JSON.stringify(result) }],
  });
}
