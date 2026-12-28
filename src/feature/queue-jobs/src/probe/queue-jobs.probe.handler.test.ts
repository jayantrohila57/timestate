import type { Job } from "@timestate/packages-queue";
import type { ProbeJobPayload } from "./queue-jobs.probe.schema.js";

import { beforeEach, describe, expect, it, vi } from "vitest";

import { handleProbeJob, TransientProbeJobError } from "./queue-jobs.probe.handler.js";

vi.mock("./queue-jobs.probe.repository.js", () => ({
  findProbeResultByRunId: vi.fn(),
  insertProbeResult: vi.fn(),
}));

import { findProbeResultByRunId, insertProbeResult } from "./queue-jobs.probe.repository.js";

const mockDb = {} as never;

function job(data: ProbeJobPayload, retryCount: number, id = "job-1"): Job<ProbeJobPayload> {
  return {
    id,
    name: "timestate.probe",
    data,
    expireInSeconds: 60,
    heartbeatSeconds: null,
    retryCount,
    signal: new AbortController().signal,
  };
}

describe("handleProbeJob", () => {
  beforeEach(() => {
    vi.mocked(findProbeResultByRunId).mockReset();
    vi.mocked(insertProbeResult).mockReset();
  });

  it("returns existing result without inserting (idempotent redelivery)", async () => {
    const existing = {
      runId: "run-1",
      messageDigest: "abc",
      completedAt: "2020-01-01T00:00:00.000Z",
    };
    vi.mocked(findProbeResultByRunId).mockResolvedValueOnce({
      runId: "run-1",
      jobId: "old-job",
      messageDigest: "abc",
      completedAt: new Date("2020-01-01T00:00:00.000Z"),
      result: existing,
    });

    const result = await handleProbeJob(mockDb, job({ runId: "run-1", message: "hi" }, 0));

    expect(result).toEqual(existing);
    expect(insertProbeResult).not.toHaveBeenCalled();
  });

  it("throws transient error until failUntilAttempt is reached", async () => {
    vi.mocked(findProbeResultByRunId).mockResolvedValue(undefined);
    vi.mocked(insertProbeResult).mockResolvedValue(true);

    await expect(
      handleProbeJob(mockDb, job({ runId: "run-2", message: "retry", failUntilAttempt: 2 }, 1)),
    ).rejects.toBeInstanceOf(TransientProbeJobError);

    await expect(
      handleProbeJob(
        mockDb,
        job({ runId: "run-2", message: "retry", failUntilAttempt: 2 }, 2),
        () => new Date("2024-06-01T12:00:00.000Z"),
      ),
    ).resolves.toMatchObject({
      runId: "run-2",
      completedAt: "2024-06-01T12:00:00.000Z",
    });
  });
});
