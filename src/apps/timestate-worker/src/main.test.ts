import type { Server } from "node:http";

import { describe, expect, it, vi } from "vitest";

import { startWorker } from "./main.js";
import * as server from "./server.js";

const { info } = vi.hoisted(() => ({
  info: vi.fn(),
}));

vi.mock("@timestate/feature/object-storage", () => ({
  createObjectStorageService: () => ({
    ensureBucket: vi.fn().mockResolvedValue(undefined),
  }),
}));

vi.mock("@timestate/feature/queue-jobs", () => ({
  registerProbeWorker: vi.fn().mockResolvedValue(async () => {}),
}));

vi.mock("@timestate/packages/storage", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@timestate/packages/storage")>();
  return {
    ...actual,
    createS3Client: () => ({ destroy: vi.fn() }),
    pingS3: vi.fn().mockResolvedValue({ ok: true, value: undefined }),
  };
});

vi.mock("@timestate/packages/db", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@timestate/packages/db")>();
  return {
    ...actual,
    createDb: () => ({
      db: {},
      pool: { end: vi.fn().mockResolvedValue(undefined) },
    }),
    closeDb: vi.fn().mockResolvedValue(undefined),
    pingDb: vi.fn().mockResolvedValue({ ok: true, value: undefined }),
  };
});

vi.mock("@timestate/packages/queue", () => ({
  createPgBoss: vi.fn(() => ({})),
  startPgBoss: vi.fn().mockResolvedValue({}),
  stopPgBoss: vi.fn().mockResolvedValue(undefined),
  pingQueue: vi.fn().mockResolvedValue({ ok: true, value: undefined }),
}));

vi.mock("@timestate/packages/config", () => ({
  workerEnv: {
    load: () => ({
      NODE_ENV: "test",
      LOG_LEVEL: "info",
      WORKER_MESSAGE: "hello world",
      PORT: 0,
      HOSTNAME: "127.0.0.1",
      DATABASE_URL: "postgresql://local/test",
      S3_ENDPOINT: "http://localhost:4004",
      S3_ACCESS_KEY_ID: "x",
      S3_SECRET_ACCESS_KEY: "y",
      S3_REGION: "us-east-1",
      S3_BUCKET: "timestate",
    }),
  },
}));

vi.mock("@timestate/packages/logger", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@timestate/packages/logger")>();
  return {
    ...actual,
    createLogger: () => ({ info, warn: vi.fn() }),
  };
});

describe("startWorker", () => {
  it("starts pg-boss, registers probe worker, and listens", async () => {
    info.mockClear();
    const listen = vi.fn((_port: number, _host: string, cb: () => void) => cb());
    const fakeServer = { listen, on: vi.fn(), close: vi.fn() } as unknown as Server;
    vi.spyOn(server, "createWorkerServer").mockReturnValue(fakeServer);

    await startWorker({ rootDir: "/tmp/worker" });

    expect(info).toHaveBeenCalledWith(
      expect.objectContaining({ message: "hello world" }),
      "listening",
    );
  });
});
