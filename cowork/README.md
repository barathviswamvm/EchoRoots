# Walk with Amma · Sarvam Cowork

[Replay the fictional week](https://walk-with-amma.vercel.app/cowork) · [Download the example](https://walk-with-amma.vercel.app/cowork/example.json) · [Open Sunday Letter](https://walk-with-amma.vercel.app/#sunday)

The **Managed Agent** plans a walk from two fictional stories. The **Sunday Letter skill** writes a letter after a walker reviews and shares a week. The optional **MCP server** offers two read-only tools for calculating a walk and preparing a letter request.

## Try the live walking agent

1. Open [Stories from home](https://walk-with-amma.vercel.app/?lang=en#stories). Listen to one of the three stories, or tap a question to hear just its answer. The recordings are bundled with the app.
2. Under **Sarvam Cowork**, select two stories and choose **Plan a walk**. For a [Hindi example](https://walk-with-amma.vercel.app/?lang=hi#stories), try the cricket match and the kulfi bell. This action uses Sarvam credits.
3. Review the title, cue and question. **Pin to Today** saves the challenge and starting count locally. If a challenge already exists, you can choose whether to replace it. After 500 new steps the question becomes a recording prompt. Demo steps cannot unlock it.

The [server route](../app/api/cowork/route.ts) accepts two distinct published IDs in one language. It looks up the fictional scenes and sends their text, cues and language to a fresh conversation with the [deployed agent](../lib/walking-agent.mjs). Recordings, names, step totals and private stories stay out of this call. The app validates the structured reply and uses one of the two prewritten cues for the walk. The model has no enabled built-in tools. Counting and unlocking happen on the device.

## Workspace owner setup

Use Node 22 and a server-only `SARVAM_API_KEY` with access to Sarvam Managed Agents in the workspace that will serve the app. The [setup script](../build-tools/setup-cowork.mjs) reads the process environment. If the key is already exported, run `node build-tools/setup-cowork.mjs` from the repository root. For a local key stored in the untracked `.env.local`, use this command instead.

```sh
node --env-file=.env.local build-tools/setup-cowork.mjs
```

The script looks for **Walk with Amma**. It creates the agent if missing, saves and deploys a version if needed, then checks for a live version. It stops on duplicate names or a conflicting draft. Review the workspace before using `--update-settings`, which writes the configured settings and deploys a version. Use a server key for the same workspace at runtime. Public requests cannot provision or modify this agent. The skill upload and MCP connector below are optional separate workflows.

## Replay a saved Sarvam Cowork reply

1. Open [Sunday Letter](https://walk-with-amma.vercel.app/#sunday). Choose **Try the sample in Cowork → Use saved sample reply → Preview letter**. This uses a saved English reply from a fictional week.
2. Compare the [input](../lib/sample-week.json) and [reply](../lib/sample-letter.json). The app checks the week and the five reply fields, then supplies the 3,400 steps and five flowers from its own input.
3. Pin the reflection to Today to take the question on a new 500-step walk. Previewing the example leaves the step log unchanged.

To generate a new reply, unzip the [skill download](https://walk-with-amma.vercel.app/amma-sunday-letter.zip). In [Cowork Skills](https://indus.sarvam.ai/indus/skills), select **New skill → Upload** and choose [SKILL.md](amma-sunday-letter/SKILL.md). Return to Sunday Letter and use **Copy request**. Paste it into a [new Cowork chat](https://indus.sarvam.ai/indus/), enable the skill if asked, then paste only the returned JSON into **Cowork reply**. Choose **Preview letter**. Wording may differ. The walker controls both copy steps.

## Connect the MCP tools

| Setting        | Value                                       |
| -------------- | ------------------------------------------- |
| Server name    | `walk-with-amma`                            |
| Transport      | Streamable HTTP                             |
| Server URL     | `https://walk-with-amma.vercel.app/api/mcp` |
| Authentication | `none` (public)                             |

Use those settings in an MCP client. A browser GET returns 405 because the server accepts JSON-RPC POST requests and provides no standalone event stream.

For a Sarvam Managed Agent, follow [Sarvam’s MCP connector guide](https://docs.sarvam.ai/managed-agents/features/mcp-connectors). An authorized workspace owner registers this server using the following body for `POST /v2/apps` on the Managed Agents API.

```json
{
  "name": "walk-with-amma",
  "serverUrl": "https://walk-with-amma.vercel.app/api/mcp",
  "auth": { "type": "none" }
}
```

Wait for Sarvam’s security review to pass. List tools with `sarvam.apps.tools.list(server.id)`, attach the returned server ID to the selected agent with `POST /v1/agents/{agentId}/apps/{serverId}`, then save a version and deploy that agent. Sarvam account credentials belong only on calls to Sarvam’s own API. The public MCP endpoint needs no token. The saved skill example demonstrates the separate manual workflow and makes no claim about a workspace’s MCP approval status.

### Compare two full weeks

Ask the agent to use `compare_walk_weeks` with these fictional daily counts, oldest day first.

```json
{
  "previous": [300, 0, 500, 600, 100, 0, 450],
  "current": [500, 0, 700, 600, 500, 0, 1100],
  "language": "Hindi",
  "minutes": 5
}
```

The result gives 1,950 → 3,400 steps, five days with at least 500 steps, and a median active day of 600. The app’s [goal logic](../lib/fitness.mjs) suggests an optional 650 steps. The independent [guided walk](../lib/workout.mjs) lasts one minute for warm-up, three for the brisk section and one for cool-down, with Hindi cues. Set `restDay` to true to omit the proposal. A zero baseline returns no percentage. Fewer than three active days returns no median. The comparison only describes recorded steps.

### Prepare a Sunday Letter

Call `prepare_sunday_walk` with `{}` for the fictional example. The result includes a `skillRequest`, a saved `savedReply` and the next walk’s reflection. Paste only the JSON object inside `savedReply` into the app’s sample form.

For your own week, choose **Create my letter**, leave the memory fields blank and use **Review the exact request → Download week.json**. Use its contents as `packet`. The following fictional example asks for Hindi.

```json
{
  "packet": {
    "format": "amma-week-1",
    "week": "2026-12-20",
    "language": "Hindi",
    "steps": 3400,
    "flowers": 5,
    "excerpts": []
  }
}
```

This returns a validated request for the skill. Use `skillRequest` in Cowork and bring the completed reply back to the matching week in the app. The endpoint never generates a letter or fills a personal week with the saved reply.

## Privacy and verification

The MCP endpoint processes only supplied inputs. It cannot open the walker’s account, store a letter, read recordings, update a walk or contact an outside service. A requesting client or agent can see the totals shared with it. Use fictional data for a demo. The tools reject text excerpts, extra fields, invalid dates, unsupported languages and malformed or oversized requests.

[Route](../app/api/mcp/route.ts) · [Tool implementation](../lib/walk-mcp.mjs) · [Skill importer](../lib/sunday.mjs) · [Protocol tests](../tests/walk-mcp.test.mjs)

For local tests from the repo root, use Node 22 and run `node --test tests/agent.test.mjs tests/walk-mcp.test.mjs tests/sunday.test.mjs tests/letter-proof.test.mjs`. These tests cover sample audio, agent validation, the saved letter and MCP requests. They require no account or credit. The MCP server supports [2025 handshake clients](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports) and [2026 per-request discovery](https://modelcontextprotocol.io/specification/2026-07-28/basic/versioning).
