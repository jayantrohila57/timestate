import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { ApiHostRuntime } from "@timestate/feature/api-host";
import { timestateApiEnv } from "@timestate/packages/config";
import { createLogger } from "@timestate/packages/logger";
import { describe, expect, it, vi } from "vitest";
import { createServer } from "@/server/server.client";

const appRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");

function testRuntime(): ApiHostRuntime {
  const env = timestateApiEnv.load({ rootDir: appRoot }, { NODE_ENV: "test", LOG_LEVEL: "warn" });
  const logger = createLogger({ name: "timestate-api-test", level: "warn" });
  return {
    env,
    logger,
    database: {} as never,
    s3: { destroy: vi.fn() } as never,
    objectStorage: { bucket: "test", ensureBucket: vi.fn() } as never,
    ollama: {} as never,
    auth: {} as never,
  };
}

describe("createServer", () => {
  it("returns 404 outside /api/rpc", async () => {
    const server = createServer(testRuntime());

    const root = await server.inject({ method: "GET", url: "/" });
    expect(root.statusCode).toBe(404);

    await server.close();
  });
});
