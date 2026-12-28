import { describe, expect, it } from "vitest";

import { createFastifyServer } from "./fastify.client.js";
import { registerTimestateBrowserCors } from "./fastify.cors.js";

describe("registerTimestateBrowserCors", () => {
  it("reflects allowed origins and answers preflight", async () => {
    const server = createFastifyServer();
    registerTimestateBrowserCors(server, {
      allowedOrigins: ["http://localhost:4000"],
    });

    server.get("/ping", async () => "ok");

    try {
      const preflight = await server.inject({
        method: "OPTIONS",
        url: "/api/rpc/auth/session",
        headers: { origin: "http://localhost:4000" },
      });
      expect(preflight.statusCode).toBe(204);
      expect(preflight.headers["access-control-allow-origin"]).toBe("http://localhost:4000");
      expect(preflight.headers["access-control-allow-credentials"]).toBe("true");

      const blocked = await server.inject({
        method: "GET",
        url: "/ping",
        headers: { origin: "https://evil.example" },
      });
      expect(blocked.headers["access-control-allow-origin"]).toBeUndefined();
    } finally {
      await server.close();
    }
  });
});
