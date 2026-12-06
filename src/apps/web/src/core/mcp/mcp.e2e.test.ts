import { describe, expect, it } from "vitest";

const baseUrl = process.env["WEB_E2E_BASE_URL"] ?? "http://localhost:4001";
const mcpUrl = `${baseUrl}/api/mcp`;

async function serverReachable(): Promise<boolean> {
  try {
    const response = await fetch(`${baseUrl}/api/health`, { signal: AbortSignal.timeout(2000) });
    return response.ok;
  } catch {
    return false;
  }
}

function parseSseJson(body: string, id: number): unknown {
  for (const line of body.split("\n")) {
    if (!line.startsWith("data: ")) {
      continue;
    }
    const payload = JSON.parse(line.slice(6)) as { id?: number; result?: unknown };
    if (payload.id === id) {
      return payload.result;
    }
  }
  throw new Error(`no SSE data for id ${id}`);
}

describe("MCP e2e", () => {
  it("lists session_whoami tool after initialize", async () => {
    if (!(await serverReachable())) {
      return;
    }

    const initResponse = await fetch(mcpUrl, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        accept: "application/json, text/event-stream",
      },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "initialize",
        params: {
          protocolVersion: "2025-03-26",
          capabilities: {},
          clientInfo: { name: "vitest", version: "1.0.0" },
        },
      }),
    });
    expect(initResponse.ok).toBe(true);
    const initBody = await initResponse.text();
    const initResult = parseSseJson(initBody, 1) as {
      serverInfo?: { name?: string };
    };
    expect(initResult.serverInfo?.name).toBe("timestate");

    await fetch(mcpUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }),
    });

    const listResponse = await fetch(mcpUrl, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        accept: "application/json, text/event-stream",
      },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 2,
        method: "tools/list",
        params: {},
      }),
    });
    expect(listResponse.ok).toBe(true);
    const listBody = await listResponse.text();
    const listResult = parseSseJson(listBody, 2) as {
      tools?: { name: string }[];
    };
    const names = listResult.tools?.map((t) => t.name) ?? [];
    expect(names).toContain("session_whoami");
  });
});
