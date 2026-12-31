import { describe, expect, it, vi } from "vitest";

import {
  createVercelImportWorkflowDispatcher,
  importGeneration,
  importQueueMessage,
  importQueuePayload,
  VERCEL_IMPORT_TOPIC,
} from "./import-workflow.dispatcher.js";
import { importDeliveryDecision, rateRetrySeconds } from "./import-workflow.worker.js";

const id = "00000000-0000-4000-8000-000000000001";
const message = { itemId: id, generation: 0 };
const now = new Date("2026-12-29T00:00:00Z");

describe("Vercel import dispatch", () => {
  it("accepts only opaque ID, generation and validated trace correlation, never owner, source, password or token", () => {
    expect(importQueuePayload.safeParse(message).success).toBe(true);
    for (const extra of [
      { ownerId: id },
      { fileId: id },
      { password: "secret" },
      { runToken: id },
    ]) {
      expect(importQueuePayload.safeParse({ ...message, ...extra }).success).toBe(false);
    }
    expect(importQueuePayload.safeParse({ ...message, generation: -1 }).success).toBe(false);
    expect(
      importQueuePayload.safeParse({
        ...message,
        traceparent: "00-0123456789abcdef0123456789abcdef-0123456789abcdef-01",
        correlationId: id,
      }).success,
    ).toBe(true);
    for (const traceparent of [
      "bad",
      "00-00000000000000000000000000000000-0123456789abcdef-01",
      "00-0123456789abcdef0123456789abcdef-0000000000000000-01",
    ])
      expect(importQueuePayload.safeParse({ ...message, traceparent }).success).toBe(false);
    expect(
      importQueuePayload.safeParse({ ...message, correlationId: "user@example.com" }).success,
    ).toBe(false);
  });
  it("keeps a generation stable across automated attempts and advances on manual retry", () => {
    expect(importGeneration({ attempts: 0, consecutiveAttempts: 0 })).toBe(0);
    expect(importGeneration({ attempts: 2, consecutiveAttempts: 2 })).toBe(0);
    expect(importQueueMessage({ id, attempts: 2, consecutiveAttempts: 0 })).toEqual({
      itemId: id,
      generation: 2,
    });
    expect(importGeneration({ attempts: 3, consecutiveAttempts: 1 })).toBe(2);
  });
  it("publishes bounded, private, idempotency-keyed messages and avoids empty sends", async () => {
    const sendBatch = vi.fn().mockResolvedValue([{ status: "sent", messageId: "message" }]);
    const dispatch = createVercelImportWorkflowDispatcher({ sendBatch });
    await dispatch([]);
    expect(sendBatch).not.toHaveBeenCalled();
    await dispatch([message]);
    expect(sendBatch).toHaveBeenCalledWith(VERCEL_IMPORT_TOPIC, [
      {
        payload: message,
        idempotencyKey: expect.any(String),
        retentionSeconds: 86400,
        delaySeconds: 5,
      },
    ]);
    const first = sendBatch.mock.calls[0]?.[1][0].idempotencyKey;
    await dispatch([message]);
    expect(sendBatch.mock.calls[1]?.[1][0].idempotencyKey).not.toBe(first);
  });
  it("staggers initial requests and honours bounded Retry-After cooldowns", async () => {
    const sendBatch = vi
      .fn()
      .mockResolvedValue(
        Array.from({ length: 3 }, () => ({ status: "sent", messageId: "message" })),
      );
    await createVercelImportWorkflowDispatcher({ sendBatch })([message, message, message]);
    expect(
      sendBatch.mock.calls[0]?.[1].map((item: { delaySeconds: number }) => item.delaySeconds),
    ).toEqual([5, 10, 15]);
    expect(rateRetrySeconds(1, 120, 0)).toBe(120);
    expect(rateRetrySeconds(2, 8, 0)).toBe(20);
    expect(rateRetrySeconds(12, 5000, 0)).toBe(3600);
  });
  it("rejects partial batch and request failures so the owner transaction rolls back", async () => {
    const sendBatch = vi
      .fn()
      .mockResolvedValue([
        { status: "failed", statusCode: 503, error: "provider error", retryable: true },
      ]);
    const dispatch = createVercelImportWorkflowDispatcher({ sendBatch });
    await expect(dispatch([message])).rejects.toThrow("Import queue publish failed");
    sendBatch.mockRejectedValueOnce(new Error("secret provider detail"));
    await expect(dispatch([message])).rejects.toThrow("Import queue publish failed");
    sendBatch.mockResolvedValueOnce([]);
    await expect(dispatch([message])).rejects.toThrow("Import queue publish failed");
  });
  it("only claims authorized queued generations and defers a still-current lease", () => {
    const row = {
      attempts: 2,
      consecutiveAttempts: 2,
      status: "running" as const,
      leaseUntil: new Date(now.getTime() + 1000),
      reasonCode: null,
    };
    expect(importDeliveryDecision(row, 0, now)).toBe("defer");
    expect(
      importDeliveryDecision({ ...row, leaseUntil: new Date(now.getTime() - 1) }, 0, now),
    ).toBe("recover");
    expect(importDeliveryDecision({ ...row, status: "queued" }, 0, now)).toBe("defer");
    expect(importDeliveryDecision({ ...row, status: "queued", leaseUntil: now }, 0, now)).toBe(
      "claim",
    );
    expect(importDeliveryDecision({ ...row, status: "queued", leaseUntil: null }, 0, now)).toBe(
      "claim",
    );
    expect(
      importDeliveryDecision({ ...row, status: "queued", consecutiveAttempts: 0 }, 0, now),
    ).toBe("ack");
    expect(importDeliveryDecision({ ...row, reasonCode: "PASSWORD_RESUME" }, 0, now)).toBe("ack");
    for (const status of [
      "completed",
      "failed",
      "blocked",
      "canceled",
      "waiting_upload",
      "waiting_processing",
      "needs_password",
    ] as const) {
      expect(importDeliveryDecision({ ...row, status }, 0, now)).toBe("ack");
    }
  });
});
