import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  create: vi.fn(),
  start: vi.fn(),
  stop: vi.fn(),
  work: vi.fn(),
  stopWork: vi.fn(),
  on: vi.fn(),
}));
vi.mock("@timestate/packages-queue", () => ({
  createPgBoss: mocks.create,
  startPgBoss: mocks.start,
  stopPgBoss: mocks.stop,
}));
vi.mock("./probe/queue-jobs.probe.worker.js", () => ({ registerProbeWorker: mocks.work }));

import { startQueueJobConsumer } from "./queue-jobs.runtime.js";

beforeEach(() => {
  vi.resetAllMocks();
  mocks.create.mockReturnValue({ on: mocks.on });
  mocks.start.mockResolvedValue(undefined);
  mocks.work.mockResolvedValue(mocks.stopWork);
  mocks.stopWork.mockResolvedValue(undefined);
  mocks.stop.mockResolvedValue(undefined);
});
const options = {
  connectionString: "postgresql://localhost/test",
  db: {} as never,
  onError: vi.fn(),
};

describe("queue job consumer lifecycle", () => {
  it("starts one consumer after the queue is ready and drains it once before stopping PgBoss", async () => {
    const runtime = await startQueueJobConsumer(options);
    expect(mocks.create).toHaveBeenCalledTimes(1);
    expect(mocks.start.mock.invocationCallOrder[0]).toBeLessThan(
      mocks.work.mock.invocationCallOrder[0] ?? 0,
    );
    expect(mocks.work).toHaveBeenCalledTimes(1);
    await Promise.all([runtime.stop(), runtime.stop()]);
    expect(mocks.stopWork).toHaveBeenCalledTimes(1);
    expect(mocks.stop).toHaveBeenCalledTimes(1);
    expect(mocks.stopWork.mock.invocationCallOrder[0]).toBeLessThan(
      mocks.stop.mock.invocationCallOrder[0] ?? 0,
    );
  });
  it("cleans up PgBoss after a registration failure", async () => {
    mocks.work.mockRejectedValueOnce(new Error("probe registration failed"));
    await expect(startQueueJobConsumer(options)).rejects.toThrow("probe registration failed");
    expect(mocks.stop).toHaveBeenCalledTimes(1);
  });
  it("does not register a consumer when PgBoss startup fails", async () => {
    mocks.start.mockRejectedValueOnce(new Error("queue not ready"));
    await expect(startQueueJobConsumer(options)).rejects.toThrow("queue not ready");
    expect(mocks.work).not.toHaveBeenCalled();
    expect(mocks.stop).toHaveBeenCalledTimes(1);
  });
});
