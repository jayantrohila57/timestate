import type { TimestateApiRuntime } from "@/runtime/runtime.types";

import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  start: vi.fn(),
  stop: vi.fn(),
  listen: vi.fn(),
  createServer: vi.fn(),
  close: vi.fn(),
}));
vi.mock("@timestate/feature/queue-jobs", () => ({ startQueueJobConsumer: mocks.start }));
vi.mock("@timestate/packages/fastify", () => ({ listenFastify: mocks.listen }));
vi.mock("@/server/server.client", () => ({ createServer: mocks.createServer }));

import { startServer } from "./server.listen.js";

beforeEach(() => {
  vi.resetAllMocks();
  mocks.start.mockResolvedValue({ stop: mocks.stop });
  mocks.stop.mockResolvedValue(undefined);
  mocks.close.mockResolvedValue(undefined);
  mocks.createServer.mockReturnValue({ close: mocks.close });
  mocks.listen.mockResolvedValue(undefined);
});
function runtime(queueProvider: "pgboss" | "vercel" = "pgboss") {
  const hooks: Array<() => void | Promise<void>> = [];
  const host = {
    env: {
      DATABASE_URL: "postgresql://localhost/test",
      PORT: 4001,
      HOSTNAME: "127.0.0.1",
      QUEUE_PROVIDER: queueProvider,
    },
    database: { db: {} },
    logger: { info: vi.fn(), error: vi.fn() },
    addShutdownHook: (hook: () => void | Promise<void>) => hooks.push(hook),
  } as unknown as TimestateApiRuntime;
  return { host, hooks };
}
describe("API-owned queue startup and shutdown", () => {
  it("awaits exactly one queue consumer before HTTP listen and drains on shutdown", async () => {
    const { host, hooks } = runtime();
    await startServer(host);
    expect(mocks.start).toHaveBeenCalledTimes(1);
    expect(mocks.start.mock.invocationCallOrder[0]).toBeLessThan(
      mocks.listen.mock.invocationCallOrder[0] ?? 0,
    );
    expect(hooks).toHaveLength(1);
    await hooks[0]?.();
    expect(mocks.close).toHaveBeenCalledTimes(1);
    expect(mocks.stop).toHaveBeenCalledTimes(1);
    expect(mocks.close.mock.invocationCallOrder[0]).toBeLessThan(
      mocks.stop.mock.invocationCallOrder[0] ?? 0,
    );
  });
  it("does not start or stop pg-boss when the managed queue is selected", async () => {
    const { host, hooks } = runtime("vercel");
    await startServer(host);
    expect(mocks.start).not.toHaveBeenCalled();
    expect(mocks.listen).toHaveBeenCalledOnce();
    await hooks[0]?.();
    expect(mocks.close).toHaveBeenCalledOnce();
    expect(mocks.stop).not.toHaveBeenCalled();
  });
  it("never listens when the queue cannot start", async () => {
    mocks.start.mockRejectedValueOnce(new Error("queue failed"));
    await expect(startServer(runtime().host)).rejects.toThrow("queue failed");
    expect(mocks.listen).not.toHaveBeenCalled();
  });
  it("stops the consumer when listening fails", async () => {
    mocks.listen.mockRejectedValueOnce(new Error("port unavailable"));
    await expect(startServer(runtime().host)).rejects.toThrow("port unavailable");
    expect(mocks.stop).toHaveBeenCalledTimes(1);
  });
});
