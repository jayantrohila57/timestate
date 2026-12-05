import type { Server } from "node:http";
import { describe, expect, it, vi } from "vitest";
import * as env from "./env.js";
import { main } from "./main.js";
import * as server from "./server.js";

const { info } = vi.hoisted(() => ({
  info: vi.fn(),
}));

vi.mock("@timestate/packages/db", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@timestate/packages/db")>();
  return {
    ...actual,
    createDb: () => ({
      db: {},
      pool: { end: vi.fn().mockResolvedValue(undefined) },
    }),
    closeDb: vi.fn().mockResolvedValue(undefined),
    pingDb: vi.fn().mockResolvedValue(undefined),
  };
});

vi.mock("@timestate/packages/logger", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@timestate/packages/logger")>();
  return {
    ...actual,
    createLogger: () => ({ info }),
  };
});

describe("main", () => {
  it("logs startup and listens", () => {
    info.mockClear();
    vi.spyOn(env, "loadWorkerEnv").mockReturnValue({
      NODE_ENV: "test",
      LOG_LEVEL: "info",
      WORKER_MESSAGE: "hello world",
      PORT: 4002,
      DATABASE_URL: "postgresql://timestate:localdev@localhost:4003/timestate",
    });
    const listen = vi.fn((_port: number, cb?: () => void) => {
      cb?.();
    });
    vi.spyOn(server, "createWorkerServer").mockReturnValue({ listen } as unknown as Server);
    main();
    expect(listen).toHaveBeenCalledWith(4002, expect.any(Function));
    expect(info).toHaveBeenCalledWith({ port: 4002, message: "hello world" }, "listening");
  });
});
