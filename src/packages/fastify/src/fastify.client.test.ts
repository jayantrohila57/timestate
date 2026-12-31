import { describe, expect, it } from "vitest";

import { createLogger, currentOperationContext } from "@timestate/packages-logger";

import { createFastifyServer } from "./fastify.client.js";

describe("createFastifyServer", () => {
  it("returns a Fastify instance with default 404", async () => {
    const logger = createLogger({ name: "fastify-test", level: "warn" });
    const server = createFastifyServer({ logger });

    const response = await server.inject({ method: "GET", url: "/" });
    expect(response.statusCode).toBe(404);

    await server.close();
  });
  it("generates correlated request IDs, rejecting caller-controlled ID values", async () => {
    const server = createFastifyServer();
    server.get("/synthetic/:id", async (request) => ({
      requestId: request.id,
      current: currentOperationContext()?.requestId,
    }));
    const responses = await Promise.all([
      server.inject({
        method: "GET",
        url: "/synthetic/one",
        headers: { "x-request-id": "PRIVATE" },
      }),
      server.inject({ method: "GET", url: "/synthetic/two" }),
    ]);
    for (const response of responses) {
      const body = response.json();
      expect(body.requestId).toMatch(/^[0-9a-f-]{36}$/u);
      expect(body.current).toBe(body.requestId);
      expect(response.headers["x-request-id"]).toBe(body.requestId);
    }
    expect(responses[0]?.json().requestId).not.toBe(responses[1]?.json().requestId);
    await server.close();
  });
});
