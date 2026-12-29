import {
  CreateBucketCommand,
  GetObjectCommand,
  HeadBucketCommand,
  ListObjectsV2Command,
  PutObjectCommand,
} from "@aws-sdk/client-s3";
import { describe, expect, it, vi } from "vitest";

import { createObjectStorageService } from "./object-storage.client.js";

describe("createObjectStorageService", () => {
  it("creates bucket when HeadBucket returns 404", async () => {
    const send = vi
      .fn()
      .mockRejectedValueOnce({ $metadata: { httpStatusCode: 404 } })
      .mockResolvedValueOnce({});
    const service = createObjectStorageService({ client: { send } as never, bucket: "timestate" });

    await service.ensureBucket();

    expect(send).toHaveBeenNthCalledWith(1, expect.any(HeadBucketCommand));
    expect(send).toHaveBeenNthCalledWith(2, expect.any(CreateBucketCommand));
  });

  it("putObject sends PutObjectCommand", async () => {
    const send = vi.fn().mockResolvedValue({});
    const service = createObjectStorageService({ client: { send } as never, bucket: "timestate" });

    await service.putObject({ key: "a.txt", body: "hi", contentType: "text/plain" });

    expect(send).toHaveBeenCalledWith(expect.any(PutObjectCommand));
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({
        input: expect.objectContaining({ Bucket: "timestate", Key: "a.txt", IfNoneMatch: "*" }),
      }),
    );
  });

  it("pings the selected bucket without creating it", async () => {
    const send = vi.fn().mockRejectedValue({ $metadata: { httpStatusCode: 404 } });
    const service = createObjectStorageService({ client: { send } as never, bucket: "test" });
    await expect(service.ping()).rejects.toMatchObject({ $metadata: { httpStatusCode: 404 } });
    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith(expect.any(HeadBucketCommand));
  });

  it("reads bounded streamed data and cancels before oversized reads", async () => {
    const bytes = new Uint8Array([1, 2, 3]);
    const stream = () =>
      new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(bytes);
          controller.close();
        },
      });
    const cancel = vi.fn();
    const send = vi
      .fn()
      .mockResolvedValueOnce({ ContentLength: 3, Body: { transformToWebStream: stream } })
      .mockResolvedValueOnce({
        ContentLength: 3,
        Body: { transformToWebStream: () => new ReadableStream<Uint8Array>({ cancel }) },
      });
    const service = createObjectStorageService({ client: { send } as never, bucket: "test" });
    expect(await service.getObjectBody("legacy/filename.pdf", 3)).toEqual(bytes);
    await expect(service.getObjectBody("legacy/filename.pdf", 2)).rejects.toMatchObject({
      code: "BODY_LIMIT",
    });
    expect(cancel).toHaveBeenCalledOnce();
    expect(send).toHaveBeenCalledWith(expect.any(GetObjectCommand));
  });

  it("lists all prefix pages without returning duplicate keys or looping", async () => {
    const send = vi
      .fn()
      .mockResolvedValueOnce({
        IsTruncated: true,
        NextContinuationToken: "next",
        Contents: [{ Key: "owner/a" }],
      })
      .mockResolvedValueOnce({
        IsTruncated: false,
        Contents: [{ Key: "owner/a" }, { Key: "owner/b" }],
      });
    const service = createObjectStorageService({ client: { send } as never, bucket: "test" });
    expect(await service.listObjectKeys("owner/")).toEqual(["owner/a", "owner/b"]);
    expect(send).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        input: expect.objectContaining({ Prefix: "owner/", ContinuationToken: "next" }),
      }),
    );
    expect(send).toHaveBeenCalledWith(expect.any(ListObjectsV2Command));
    send.mockResolvedValue({ IsTruncated: true, NextContinuationToken: "repeat", Contents: [] });
    await expect(service.listObjectKeys("owner/")).rejects.toMatchObject({
      code: "INVALID_RESPONSE",
    });
  });
});
