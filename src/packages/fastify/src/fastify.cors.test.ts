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
    server.post("/ping", async () => "ok");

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
      expect(blocked.headers["cache-control"]).toBe("no-store");
      for (const origin of ["https://evil.example", "null"]) {
        const foreign = await server.inject({ method: "POST", url: "/ping", headers: { origin } });
        expect(foreign.statusCode).toBe(403);
      }
      const allowed = await server.inject({
        method: "POST",
        url: "/ping",
        headers: { origin: "http://localhost:4000" },
      });
      expect(allowed.statusCode).toBe(200);
    } finally {
      await server.close();
    }
  });
});
