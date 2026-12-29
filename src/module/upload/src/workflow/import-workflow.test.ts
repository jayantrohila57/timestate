import { describe, expect, it } from "vitest";

import { aggregateWorkflowStatus } from "./import-workflow.repository.js";
import {
  workflowInputs,
  workflowItemRecord,
  workflowJournalEntry,
} from "./import-workflow.schema.js";

const id = "00000000-0000-4000-8000-000000000001";
const statuses = (...values: string[]) => values.map((status) => ({ status }));
describe("durable import contracts", () => {
  it("rejects duplicate and oversized upload batches", () => {
    const input = (uploadIds: string[]) => ({
      query: {},
      params: {},
      body: { idempotencyKey: "qa", uploadIds },
    });
    expect(workflowInputs.create.schema.safeParse(input([id])).success).toBe(true);
    expect(workflowInputs.create.schema.safeParse(input([id, id])).success).toBe(false);
    expect(workflowInputs.create.schema.safeParse(input([])).success).toBe(false);
    expect(
      workflowInputs.create.schema.safeParse(
        input(Array.from({ length: 21 }, () => crypto.randomUUID())),
      ).success,
    ).toBe(false);
  });
  it("requires one unique client file ID and checksum per atomic file intent", () => {
    const intent = {
      clientFileId: id,
      fileName: "qa.txt",
      mimeType: "text/plain",
      totalBytes: 1,
      sha256Hex: "a".repeat(64),
    };
    const input = (files: unknown[]) => ({
      query: {},
      params: {},
      body: { idempotencyKey: "qa", files },
    });
    expect(workflowInputs.create.schema.safeParse(input([intent])).success).toBe(true);
    expect(workflowInputs.create.schema.safeParse(input([intent, intent])).success).toBe(false);
    expect(
      workflowInputs.create.schema.safeParse(input([{ ...intent, sha256Hex: undefined }])).success,
    ).toBe(false);
    expect(
      workflowInputs.create.schema.safeParse({
        ...input([intent]),
        body: { ...input([intent]).body, uploadIds: [id] },
      }).success,
    ).toBe(false);
  });
  it("requires matching item and batch paths for password attempts", () => {
    const input = {
      query: {},
      params: { id, itemId: id },
      body: { password: "known test password" },
    };
    expect(workflowInputs.password.schema.safeParse(input).success).toBe(true);
    expect(workflowInputs.password.schema.safeParse({ ...input, params: { id } }).success).toBe(
      false,
    );
    expect(
      workflowInputs.password.schema.safeParse({ ...input, body: { password: "" } }).success,
    ).toBe(false);
    expect(Object.keys(workflowItemRecord.shape)).not.toContain("password");
    expect(Object.keys(workflowItemRecord.shape)).not.toContain("runToken");
  });
  it("keeps durable journal events time-safe and excludes internal lease and document secrets", () => {
    const event = {
      id,
      stage: "extracting",
      status: "needs_password",
      timestamp: "2026-01-01T00:00:00.000Z",
      attempt: 2,
      attemptId: id,
      substep: "extract_text",
      reasonCode: "PASSWORD_INVALID",
      startedAt: "2026-01-01T00:00:00.000Z",
      endedAt: "2026-01-01T00:00:00.025Z",
      durationMs: 25,
    };
    expect(
      workflowJournalEntry.parse({ ...event, password: "secret", runToken: "private" }),
    ).toEqual(event);
    expect(workflowJournalEntry.safeParse({ ...event, durationMs: -1 }).success).toBe(false);
    expect(workflowJournalEntry.safeParse({ ...event, status: "invented" }).success).toBe(false);
    expect(
      workflowJournalEntry.parse({
        ...event,
        status: "skipped",
        startedAt: null,
        endedAt: null,
        durationMs: null,
      }).durationMs,
    ).toBeNull();
  });
  it("keeps needs-password and partial completion distinct from successful completion", () => {
    expect(aggregateWorkflowStatus(statuses("waiting_upload", "queued"))).toBe("pending");
    expect(aggregateWorkflowStatus(statuses("waiting_upload", "waiting_processing"))).toBe(
      "pending",
    );
    expect(aggregateWorkflowStatus(statuses("waiting_processing", "canceled"))).toBe(
      "waiting_processing",
    );
    expect(aggregateWorkflowStatus(statuses("waiting_processing"))).toBe("waiting_processing");
    expect(
      workflowInputs.process.schema.safeParse({ query: {}, params: { id }, body: {} }).success,
    ).toBe(true);
    expect(
      workflowInputs.process.schema.safeParse({
        query: {},
        params: { id },
        body: { password: "not accepted" },
      }).success,
    ).toBe(false);
    expect(aggregateWorkflowStatus(statuses("completed", "running"))).toBe("running");
    expect(aggregateWorkflowStatus(statuses("completed", "needs_password"))).toBe("needs_password");
    expect(aggregateWorkflowStatus(statuses("completed", "blocked"))).toBe("partial");
    expect(aggregateWorkflowStatus(statuses("blocked"))).toBe("blocked");
    expect(aggregateWorkflowStatus(statuses("failed"))).toBe("failed");
    expect(aggregateWorkflowStatus(statuses("canceled"))).toBe("canceled");
    expect(aggregateWorkflowStatus(statuses("completed", "completed"))).toBe("completed");
  });
});
