import { ListBucketsCommand } from "@aws-sdk/client-s3";
import { describe, expect, it, vi } from "vitest";

import { pingS3 } from "./storage.health.js";

describe("pingS3", () => {
  it("returns ok when list buckets succeeds", async () => {
    const client = { send: vi.fn().mockResolvedValue({}) };
    await expect(pingS3(client as never)).resolves.toEqual({ ok: true, value: undefined });
    expect(client.send).toHaveBeenCalledWith(expect.any(ListBucketsCommand));
  });

  it("returns problem when send fails", async () => {
    const client = { send: vi.fn().mockRejectedValue(new Error("connection refused")) };
    const result = await pingS3(client as never);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.problem.code).toBe("STORAGE_PING_FAILED");
    }
  });
});
