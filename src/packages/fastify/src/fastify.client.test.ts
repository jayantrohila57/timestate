import { describe, expect, it } from "vitest";

import { createLogger } from "@timestate/packages-logger";

import { createFastifyServer } from "./fastify.client.js";

describe("createFastifyServer", () => {
  it("returns a Fastify instance with default 404", async () => {
    const logger = createLogger({ name: "fastify-test", level: "warn" });
    const server = createFastifyServer({ logger });

    const response = await server.inject({ method: "GET", url: "/" });
    expect(response.statusCode).toBe(404);

    await server.close();
  });
});
