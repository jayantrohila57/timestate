import { ListBucketsCommand } from "@aws-sdk/client-s3";
import { describe, expect, it, vi } from "vitest";
import { pingS3 } from "./storage.health.js";

describe("pingS3", () => {
  it("resolves when ListBuckets succeeds", async () => {
    const client = { send: vi.fn().mockResolvedValue({ Buckets: [] }) };
    await expect(pingS3(client as never)).resolves.toBeUndefined();
    expect(client.send).toHaveBeenCalledWith(expect.any(ListBucketsCommand));
  });

  it("rejects when ListBuckets fails", async () => {
    const client = { send: vi.fn().mockRejectedValue(new Error("connection refused")) };
    await expect(pingS3(client as never)).rejects.toThrow("connection refused");
  });
});
