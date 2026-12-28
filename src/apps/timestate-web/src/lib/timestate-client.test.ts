import { describe, expect, it, vi } from "vitest";

import { defaultDisplayPreferences } from "@timestate/feature-intl";

import { parseTimestateEnvelope, timestateRpcCall } from "@/lib/timestate-client";

describe("parseTimestateEnvelope", () => {
  it("unwraps oRPC json payloads", () => {
    const envelope = parseTimestateEnvelope<{ ok: boolean }>({
      json: { status: "success", message: "", data: { ok: true }, error: null },
    });
    expect(envelope.data).toEqual({ ok: true });
  });
});

describe("timestateRpcCall", () => {
  it("sends credentials, locale headers, and the RPC input shell", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          json: { status: "success", message: "", data: null, error: null },
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    await timestateRpcCall("auth/session", { body: {} }, defaultDisplayPreferences("en-IN"), {
      apiOrigin: "http://localhost:4001",
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:4001/api/rpc/auth/session",
      expect.objectContaining({
        credentials: "include",
        method: "POST",
        headers: expect.objectContaining({
          "content-type": "application/json",
          "timestate-locale": "en-IN",
        }),
      }),
    );

    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    const body = JSON.parse(String(init.body));
    expect(body).toEqual({ json: { query: {}, params: {}, body: {} } });

    vi.unstubAllGlobals();
  });
});
