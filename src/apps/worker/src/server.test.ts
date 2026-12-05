import { request } from "node:http";
import { createLogger } from "@timestate/packages/logger";
import { describe, expect, it, vi } from "vitest";
import { createWorkerServer } from "./server.js";

describe("createWorkerServer", () => {
  it("logs each HTTP request", async () => {
    const env = {
      NODE_ENV: "test" as const,
      LOG_LEVEL: "info" as const,
      WORKER_MESSAGE: "hello world",
      PORT: 4002,
      DATABASE_URL: "postgresql://timestate:localdev@localhost:4003/timestate",
      S3_ENDPOINT: "http://localhost:4004",
      S3_ACCESS_KEY_ID: "timestate",
      S3_SECRET_ACCESS_KEY: "localdev",
      S3_REGION: "us-east-1",
      S3_BUCKET: "timestate",
    };
    const logger = createLogger({ name: "worker-test", level: "info" });
    const logSpy = vi.spyOn(logger, "info");

    const server = createWorkerServer(env, logger);
    await new Promise<void>((resolve) => server.listen(0, resolve));
    const port = (server.address() as { port: number }).port;

    await new Promise<void>((resolve, reject) => {
      request(`http://127.0.0.1:${port}/health`, (res) => {
        res.resume();
        res.on("end", () => resolve());
        res.on("error", reject);
      }).end();
    });

    expect(logSpy).toHaveBeenCalledWith({ method: "GET", url: "/health" }, "request");
    logSpy.mockRestore();
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve())),
    );
  });
});
