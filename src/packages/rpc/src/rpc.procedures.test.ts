import { call } from "@orpc/server";
import { describe, expect, it, vi } from "vitest";
import { protectedProcedure, publicProcedure } from "./rpc.procedures.js";
import type { TimestateRpcContext } from "./rpc.types.js";

function baseContext(overrides?: Partial<TimestateRpcContext>): TimestateRpcContext {
  return {
    env: {},
    logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() } as never,
    database: {} as never,
    s3: { send: vi.fn() } as never,
    objectStorage: { bucket: "b", ensureBucket: vi.fn() },
    ollama: { baseUrl: "http://localhost:4006" },
    user: null,
    requestId: "test-id",
    ...overrides,
  };
}

describe("publicProcedure", () => {
  it("runs without user", async () => {
    const pong = publicProcedure.handler(async () => ({ pong: true as const }));
    await expect(call(pong, undefined, { context: baseContext() })).resolves.toEqual({
      pong: true,
    });
  });
});

describe("protectedProcedure", () => {
  it("rejects without user", async () => {
    const secret = protectedProcedure.handler(async () => "ok");
    await expect(call(secret, undefined, { context: baseContext() })).rejects.toMatchObject({
      code: "UNAUTHORIZED",
    });
  });
});
