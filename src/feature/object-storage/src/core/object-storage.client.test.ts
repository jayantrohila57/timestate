import { CreateBucketCommand, HeadBucketCommand, PutObjectCommand } from "@aws-sdk/client-s3";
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
  });
});
