import type { IncomingMessage, ServerResponse } from "node:http";

import { Readable } from "node:stream";

import { describe, expect, it, vi } from "vitest";

import { createNodeQueueCallback } from "../api/node-callback.js";

function request(method: string, body: string) {
  return Object.assign(Readable.from([Buffer.from(body)]), {
    method,
    headers: { "ce-type": "test-queue", "content-type": "application/json" },
  }) as unknown as IncomingMessage;
}
function response() {
  return { writeHead: vi.fn(), end: vi.fn(), headersSent: false };
}

describe("Node to Queue Web callback", () => {
  it("preserves the CloudEvent headers and raw payload, and returns the SDK response", async () => {
    const callback = vi.fn(async (req: Request) => {
      expect(req.headers.get("ce-type")).toBe("test-queue");
      expect(await req.json()).toEqual({ itemId: "synthetic", generation: 0 });
      return Response.json({ status: "success" });
    });
    const res = response();
    await createNodeQueueCallback(callback)(
      request("POST", JSON.stringify({ itemId: "synthetic", generation: 0 })),
      res as unknown as ServerResponse,
    );
    expect(callback).toHaveBeenCalledOnce();
    expect(res.writeHead).toHaveBeenCalledWith(
      200,
      expect.objectContaining({ "content-type": "application/json" }),
    );
    expect(JSON.parse(res.end.mock.calls[0]?.[0].toString())).toEqual({ status: "success" });
  });
  it("rejects non-POST and caps oversized callbacks without invoking the SDK", async () => {
    const callback = vi.fn(async () => new Response());
    const handler = createNodeQueueCallback(callback);
    const a = response(),
      b = response();
    await handler(request("GET", ""), a as unknown as ServerResponse);
    await handler(request("POST", "x".repeat(1024 * 1024 + 1)), b as unknown as ServerResponse);
    expect(a.writeHead).toHaveBeenCalledWith(405, expect.anything());
    expect(b.writeHead).toHaveBeenCalledWith(413, expect.anything());
    expect(callback).not.toHaveBeenCalled();
  });
});
