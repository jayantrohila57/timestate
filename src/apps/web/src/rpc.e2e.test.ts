import { describe, expect, it } from "vitest";

const baseUrl = process.env["WEB_E2E_BASE_URL"] ?? "http://localhost:4001";

type RpcJsonBody<T> = { json: T };

type TimestateEnvelope<T> = {
  status: "success" | "failed" | "error";
  message: string;
  data: T | null;
  error: { code: string; details?: unknown } | null;
};

async function postRpc<TData>(
  procedurePath: string,
  input: RpcJsonBody<unknown> = { json: { query: {}, params: {}, body: {} } },
): Promise<TimestateEnvelope<TData>> {
  const response = await fetch(`${baseUrl}/api/rpc/${procedurePath}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input),
  });
  expect(response.ok).toBe(true);
  const payload = (await response.json()) as RpcJsonBody<TimestateEnvelope<TData>>;
  return payload.json;
}

async function serverReachable(): Promise<boolean> {
  try {
    const response = await fetch(`${baseUrl}/health`, { signal: AbortSignal.timeout(2000) });
    return response.ok;
  } catch {
    return false;
  }
}

describe("web RPC e2e", () => {
  it("health procedures return TimestateResponse envelopes", async () => {
    if (!(await serverReachable())) {
      return;
    }

    const dbOk = await postRpc<{ ok: true }>("health/db/ok");
    expect(dbOk).toEqual({
      status: "success",
      message: "",
      data: { ok: true },
      error: null,
    });

    const dbSummary = await postRpc<{ ok: boolean; component: "db" }>("health/db/summary");
    expect(dbSummary.status).toBe("success");
    expect(dbSummary.data?.component).toBe("db");
    expect(typeof dbSummary.data?.ok).toBe("boolean");
    expect(dbSummary.error).toBe(null);

    const storageOk = await postRpc<{ ok: true }>("health/storage/ok");
    expect(storageOk.status).toBe("success");
    expect(storageOk.data).toEqual({ ok: true });

    const aiSummary = await postRpc<{ ok: boolean; component: "ai" }>("health/ai/summary");
    expect(aiSummary.status).toBe("success");
    expect(aiSummary.data?.component).toBe("ai");
  });
});
