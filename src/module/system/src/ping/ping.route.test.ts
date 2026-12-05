import { call } from "@orpc/server";
import type { TimestateRpcContext } from "@timestate/packages-rpc";
import { describe, expect, it, vi } from "vitest";
import { pingRoute } from "./ping.route.js";

describe("pingRoute", () => {
  it("returns pong", async () => {
    const context: TimestateRpcContext = {
      env: {},
      logger: { info: vi.fn() } as never,
      database: {} as never,
      s3: {} as never,
      objectStorage: { bucket: "b", ensureBucket: vi.fn() },
      ollama: { baseUrl: "http://localhost:4006" },
      user: null,
      requestId: "rid",
    };
    await expect(call(pingRoute, {}, { context })).resolves.toEqual({ pong: true });
  });
});
