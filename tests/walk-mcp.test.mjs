import test from "node:test";
import assert from "node:assert/strict";
import { walkMcp } from "../lib/walk-mcp.mjs";
import { brief, options, readLetter } from "../lib/sunday.mjs";
import { workoutCue } from "../lib/workout.mjs";
import sample from "../lib/sample-week.json" with { type: "json" };
import reply from "../lib/sample-letter.json" with { type: "json" };

const previous = [300, 0, 500, 600, 100, 0, 450];
const current = [500, 0, 700, 600, 500, 0, 1100];
const url = "https://walk-with-amma.vercel.app/api/mcp";
const post = (body, headers = {}) =>
  walkMcp(
    new Request(url, {
      method: "POST",
      headers: {
        "content-type": "application/json; charset=utf-8",
        accept: "application/json, text/event-stream",
        ...headers,
      },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );
const message = (method, params = {}) => ({
  jsonrpc: "2.0",
  id: "m1",
  method,
  params,
});
async function rpc(method, params, headers) {
  const response = await post(message(method, params), headers);
  const json = await response.json();
  assert.equal(json.id, "m1");
  assert.equal(json.jsonrpc, "2.0");
  assert.equal(response.headers.get("cache-control"), "no-store");
  return json;
}
async function call(name, args) {
  const { result } = await rpc("tools/call", { name, arguments: args });
  assert.equal(result.isError, false);
  assert.deepEqual(
    result.structuredContent,
    JSON.parse(result.content[0].text),
  );
  return result.structuredContent;
}

test("legacy initialize negotiates versions, accepts notification and ping, advertises only two read-only tools", async () => {
  for (const protocolVersion of [
    "2025-03-26",
    "2025-06-18",
    "2025-11-25",
    "2031-12-01",
  ]) {
    const { result } = await rpc("initialize", {
      protocolVersion,
      capabilities: {},
      clientInfo: { name: "walk-test", version: "1" },
    });
    assert.equal(
      result.protocolVersion,
      protocolVersion.startsWith("2025") ? protocolVersion : "2025-11-25",
    );
    assert.deepEqual(result.capabilities, { tools: { listChanged: false } });
  }
  const response = await post({
    jsonrpc: "2.0",
    method: "notifications/initialized",
  });
  assert.equal(response.status, 202);
  assert.equal(await response.text(), "");
  assert.deepEqual((await rpc("ping")).result, {});
  const { tools } = (
    await rpc("tools/list", {}, { "mcp-protocol-version": "2025-11-25" })
  ).result;
  assert.deepEqual(
    tools.map((t) => t.name),
    ["compare_walk_weeks", "prepare_sunday_walk"],
  );
  for (const tool of tools) {
    assert.equal(tool.annotations.readOnlyHint, true);
    assert.equal(tool.annotations.openWorldHint, false);
    assert.equal(tool.inputSchema.additionalProperties, false);
  }
  assert.equal(tools[0].inputSchema.properties.current.maxItems, 7);
});

test("comparison matches app totals and workout cues across languages", async () => {
  for (const [locale, language] of options) {
    const report = await call("compare_walk_weeks", {
      previous,
      current,
      language,
      minutes: 10,
    });
    assert.equal(report.previousSteps, 1950);
    assert.equal(report.currentSteps, 3400);
    assert.equal(report.changeSteps, 1450);
    assert.equal(report.changePercent, 74.4);
    assert.equal(report.trend, "up");
    assert.equal(report.currentWeek.daysWith500Steps, 5);
    assert.equal(report.currentWeek.daysWithRecordedSteps, 5);
    assert.equal(report.currentWeek.enoughDaysForMedian, true);
    assert.equal(report.nextWalk.referenceSteps, 600);
    assert.equal(report.nextWalk.optionalStepTarget, 650);
    assert.deepEqual(
      report.nextWalk.phases.map((p) => p.seconds),
      [120, 360, 120],
    );
    assert.deepEqual(
      report.nextWalk.phases.map((p) => p.cue),
      ["warm", "brisk", "cool"].map((key) => workoutCue(locale, key)),
    );
    assert.ok(report.nextWalk.phases.every((p) => p.cue));
  }
});

test("rest suppresses the proposal, missing history never yields an invented percentage or median", async () => {
  const empty = Array(7).fill(0);
  const rest = await call("compare_walk_weeks", {
    previous,
    current: empty,
    restDay: true,
  });
  assert.equal(rest.nextWalk, null);
  assert.equal(rest.trend, "down");
  const little = await call("compare_walk_weeks", {
    previous: empty,
    current: [0, 0, 0, 0, 0, 0, 300],
    dailyGoal: 250,
  });
  assert.equal(little.changePercent, null);
  assert.equal(little.nextWalk.referenceSteps, null);
  assert.equal(little.nextWalk.optionalStepTarget, 250);
  assert.equal(little.currentWeek.enoughDaysForMedian, false);
});

test("saved sample round-trips through the app importer, aggregate packets never get a fictional reply", async () => {
  const example = await call("prepare_sunday_walk", {});
  assert.deepEqual(example.packet, sample);
  assert.deepEqual(example.savedReply, reply);
  const letter = readLetter(JSON.stringify(example.savedReply), example.packet);
  assert.equal(letter.steps, sample.steps);
  assert.equal(letter.notice, example.challenge.whileWalking);
  assert.equal(letter.question, example.challenge.reflection);
  assert.equal(example.challenge.newSteps, 500);
  const packet = {
    ...sample,
    week: "2026-12-27",
    language: "Hindi",
    excerpts: [],
  };
  const result = await call("prepare_sunday_walk", { packet });
  assert.equal(result.skillRequest, brief(packet));
  assert.equal(result.replyFormat.week, packet.week);
  assert.equal(result.savedReply, undefined);
  assert.equal(result.mode, "totals-only");
});

test("invalid tool inputs return a tool error and never echo the supplied text", async () => {
  const packet = { ...sample, excerpts: [] };
  for (const partial of [
    { previous, current: current.slice(1) },
    { current: current.concat(9) },
    { current: [-1, ...current.slice(1)] },
    { minutes: 60 },
    { restDay: 1 },
    { current: current.map((v) => v + 0.5) },
    { current: current.map(() => 200001) },
    { language: "unknown" },
    { audio: "PRIVATE" },
  ]) {
    const { result } = await rpc("tools/call", {
      name: "compare_walk_weeks",
      arguments: { previous, current, ...partial },
    });
    assert.equal(result.isError, true);
    assert.doesNotMatch(JSON.stringify(result), /PRIVATE/);
  }
  for (const partial of [
    { flowers: 8 },
    { language: "Unknown" },
    { steps: -1 },
    { week: "2026-02-30" },
    { excerpts: ["PRIVATE"] },
    { extra: "PRIVATE" },
  ]) {
    const { result } = await rpc("tools/call", {
      name: "prepare_sunday_walk",
      arguments: { packet: { ...packet, ...partial } },
    });
    assert.equal(result.isError, true);
    assert.doesNotMatch(JSON.stringify(result), /PRIVATE/);
  }
});

test("invalid envelopes, unsupported methods, malformed or oversized bodies and unexpected browser origins are rejected", async () => {
  for (const [body, code] of [
    ["{", -32700],
    [[], -32600],
    [{ ...message("ping"), id: null }, -32600],
    [{ ...message("ping"), id: 0.2 }, -32600],
    [message("initialize"), -32602],
    [message("tools/call", { name: "missing" }), -32602],
    [message("resources/list"), -32601],
  ]) {
    assert.equal((await (await post(body)).json()).error.code, code);
  }
  assert.equal((await post(" ".repeat(16385))).status, 413);
  assert.equal(
    (await post(message("ping"), { "content-type": "text/plain" })).status,
    415,
  );
  assert.equal(
    (await post(message("ping"), { origin: "https://unrelated.example" }))
      .status,
    403,
  );
  assert.equal((await post(message("ping"), { origin: "null" })).status, 403);
  assert.equal(
    (
      await post(message("ping"), {
        origin: "https://walk-with-amma.vercel.app",
      })
    ).status,
    200,
  );
  assert.equal((await walkMcp(new Request(url))).status, 405);
  assert.equal(
    (await walkMcp(new Request(url, { method: "DELETE" }))).status,
    405,
  );
});

test("per-request MCP supports discovery, enforces metadata and matches transport headers", async () => {
  const version = "2026-07-28";
  const _meta = {
    "io.modelcontextprotocol/protocolVersion": version,
    "io.modelcontextprotocol/clientCapabilities": {},
  };
  const headers = {
    "mcp-protocol-version": version,
    "mcp-method": "server/discover",
  };
  const { result } = await rpc("server/discover", { _meta }, headers);
  assert.equal(result.resultType, "complete");
  assert.ok(result.supportedVersions.includes(version));
  assert.equal(
    result._meta["io.modelcontextprotocol/serverInfo"].name,
    "walk-with-amma",
  );
  assert.equal((await rpc("ping", {}, headers)).error.code, -32602);
  assert.equal((await rpc("ping", { _meta }, headers)).error.code, -32020);
  const name = "prepare_sunday_walk";
  const params = { name, arguments: {}, _meta };
  const callHeaders = {
    ...headers,
    "mcp-method": "tools/call",
    "mcp-name": name,
  };
  assert.equal(
    (await rpc("tools/call", params, callHeaders)).result.structuredContent
      .mode,
    "fictional-sample",
  );
  assert.equal(
    (
      await rpc("tools/call", params, {
        ...callHeaders,
        "mcp-name": "compare_walk_weeks",
      })
    ).error.code,
    -32020,
  );
  const unsupported = await rpc(
    "ping",
    {},
    { "mcp-protocol-version": "2031-09-01" },
  );
  assert.equal(unsupported.error.code, -32022);
  assert.ok(unsupported.error.data.supported.includes(version));
});
