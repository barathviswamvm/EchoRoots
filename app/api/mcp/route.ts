import { walkMcp } from "../../../lib/walk-mcp.mjs";

export const runtime = "nodejs";

export function POST(request: Request) {
  return walkMcp(request);
}

// No unsolicited messages, SSE subscription or server-side session.
export const GET = POST;
export const DELETE = POST;
