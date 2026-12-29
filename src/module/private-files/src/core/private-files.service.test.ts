import { describe, expect, it, vi } from "vitest";

import { createObjectStorageService } from "@timestate/feature-object-storage";

import { TEST_PNG_BYTES } from "./private-files.fixtures.js";
import { createMemoryPrivateFileStore } from "./private-files.memory.js";
import { defaultPrivateFileUploadPolicy } from "./private-files.policy.js";
import { createPrivateFileService } from "./private-files.service.js";

describe("createPrivateFileService", () => {
  function createFixtureService() {
    const bodies = new Map<string, Uint8Array>();
    const send = vi.fn(async (command: { input?: { Key?: string; Body?: unknown } }) => {
      const key = command.input?.Key;
      if (key === undefined) {
        return {};
      }
      if ("Body" in (command.input ?? {})) {
        const body = command.input?.Body;
        if (body instanceof Uint8Array) {
          bodies.set(key, body);
        } else if (typeof body === "string") {
          bodies.set(key, Uint8Array.from(Buffer.from(body)));
        }
        return {};
      }
      const stored = bodies.get(key);
      if (stored === undefined) {
        throw { $metadata: { httpStatusCode: 404 } };
      }
      return {
        ContentLength: stored.byteLength,
        Body: {
          transformToWebStream: () =>
            new ReadableStream<Uint8Array>({
              start(controller) {
                controller.enqueue(stored);
                controller.close();
              },
            }),
        },
      };
    });

    const objectStorage = createObjectStorageService({
      client: { send } as never,
      bucket: "test-private",
    });
    const store = createMemoryPrivateFileStore();
    const service = createPrivateFileService({
      objectStorage,
      store,
      policy: defaultPrivateFileUploadPolicy,
    });
    return { service, bodies, send, store };
  }

  it("stores a valid file for the owner and reads it back", async () => {
    const { service } = createFixtureService();

    const uploaded = await service.upload({
      ownerId: "user-a",
      fileName: "dot.png",
      declaredMimeType: "image/png",
      body: TEST_PNG_BYTES,
    });
    expect(uploaded.ok).toBe(true);
    if (!uploaded.ok) {
      return;
    }

    const read = await service.read({ requesterId: "user-a", fileId: uploaded.value.id });
    expect(read.ok).toBe(true);
    if (!read.ok) {
      return;
    }
    expect(read.value.body).toEqual(TEST_PNG_BYTES);
  });

  it("rejects invalid files before writing to storage", async () => {
    const { service } = createFixtureService();

    const result = await service.upload({
      ownerId: "user-a",
      fileName: "dot.png",
      declaredMimeType: "image/jpeg",
      body: TEST_PNG_BYTES,
    });

    expect(result.ok).toBe(false);
    if (result.ok) {
      return;
    }
    expect(result.problem.code).toBe("FILE_VALIDATION_FAILED");
  });

  it("denies reads by a different user before touching storage", async () => {
    const { service, send } = createFixtureService();

    const uploaded = await service.upload({
      ownerId: "user-a",
      fileName: "dot.png",
      declaredMimeType: "image/png",
      body: TEST_PNG_BYTES,
    });
    if (!uploaded.ok) {
      throw new Error("expected upload to succeed");
    }

    const read = await service.read({ requesterId: "user-b", fileId: uploaded.value.id });
    expect(read.ok).toBe(false);
    if (read.ok) {
      return;
    }
    expect(read.problem.code).toBe("FILE_ACCESS_DENIED");
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("reads the existing legacy stored pathname and detects changed bytes", async () => {
    const { service, store, bodies } = createFixtureService();
    const uploaded = await service.upload({
      ownerId: "user-a",
      fileName: "dot.png",
      declaredMimeType: "image/png",
      body: TEST_PNG_BYTES,
    });
    if (!uploaded.ok) throw new Error("expected upload to succeed");
    const legacyKey = "users/user-a/files/legacy/dot.png";
    await store.save({ ...uploaded.value, objectKey: legacyKey });
    bodies.set(legacyKey, TEST_PNG_BYTES);
    expect(await service.read({ requesterId: "user-a", fileId: uploaded.value.id })).toMatchObject({
      ok: true,
    });

    const tampered = Uint8Array.from(TEST_PNG_BYTES);
    tampered[0] = 0;
    bodies.set(legacyKey, tampered);
    expect(await service.read({ requesterId: "user-a", fileId: uploaded.value.id })).toMatchObject({
      ok: false,
      problem: { code: "FILE_STORAGE_FAILED" },
    });
  });
});
