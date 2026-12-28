import { beforeAll, describe, expect, it } from "vitest";

import { createObjectStorageService } from "@timestate/feature-object-storage";
import { isOk } from "@timestate/packages-errors";
import { createFastifyServer } from "@timestate/packages-fastify";
import { createS3Client, pingS3 } from "@timestate/packages-storage";

import { registerPrivateFilesWiringHarness } from "../api/private-files.harness.js";
import { TEST_PNG_BYTES } from "./private-files.fixtures.js";
import {
  privateFilesIntegrationAccessKeyId,
  privateFilesIntegrationBucket,
  privateFilesIntegrationEndpoint,
  privateFilesIntegrationRegion,
  privateFilesIntegrationSecretAccessKey,
} from "./private-files.integration.env.js";
import { createMemoryPrivateFileStore } from "./private-files.memory.js";
import { defaultPrivateFileUploadPolicy } from "./private-files.policy.js";
import { createPrivateFileService } from "./private-files.service.js";

let integrationEnabled = false;

beforeAll(async () => {
  const client = createS3Client({
    endpoint: privateFilesIntegrationEndpoint(),
    region: privateFilesIntegrationRegion(),
    accessKeyId: privateFilesIntegrationAccessKeyId(),
    secretAccessKey: privateFilesIntegrationSecretAccessKey(),
    forcePathStyle: true,
  });
  try {
    const ping = await pingS3(client);
    integrationEnabled = isOk(ping);
  } catch {
    integrationEnabled = false;
  }
}, 15_000);

describe("private files MinIO integration", () => {
  it("uploads and reads via the phase-6 harness; blocks invalid and foreign users", async ({
    skip,
  }) => {
    if (!integrationEnabled) {
      skip();
    }

    const s3 = createS3Client({
      endpoint: privateFilesIntegrationEndpoint(),
      region: privateFilesIntegrationRegion(),
      accessKeyId: privateFilesIntegrationAccessKeyId(),
      secretAccessKey: privateFilesIntegrationSecretAccessKey(),
      forcePathStyle: true,
    });
    const bucket = privateFilesIntegrationBucket();
    const objectStorage = createObjectStorageService({ client: s3, bucket });
    await objectStorage.ensureBucket();

    const service = createPrivateFileService({
      objectStorage,
      store: createMemoryPrivateFileStore(),
      policy: defaultPrivateFileUploadPolicy,
    });

    const server = createFastifyServer();
    server.addContentTypeParser("application/json", { parseAs: "string" }, (_req, body, done) => {
      try {
        done(null, JSON.parse(String(body)));
      } catch (err: unknown) {
        done(err as Error, undefined);
      }
    });
    await registerPrivateFilesWiringHarness(server, { service });

    const upload = await server.inject({
      method: "POST",
      url: "/_wiring/phase6/private-files/upload",
      headers: {
        "content-type": "application/json",
        "x-fixture-user-id": "owner-1",
      },
      payload: JSON.stringify({
        fileName: "dot.png",
        mimeType: "image/png",
        contentBase64: Buffer.from(TEST_PNG_BYTES).toString("base64"),
      }),
    });
    expect(upload.statusCode).toBe(201);
    const created = upload.json() as { id: string; sha256Hex: string };
    expect(created.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );

    const ownerRead = await server.inject({
      method: "GET",
      url: `/_wiring/phase6/private-files/${created.id}`,
      headers: { "x-fixture-user-id": "owner-1" },
    });
    expect(ownerRead.statusCode).toBe(200);
    const ownerBody = ownerRead.json() as { contentBase64: string; sha256Hex: string };
    expect(ownerBody.sha256Hex).toBe(created.sha256Hex);
    expect(Buffer.from(ownerBody.contentBase64, "base64")).toEqual(Buffer.from(TEST_PNG_BYTES));

    const strangerRead = await server.inject({
      method: "GET",
      url: `/_wiring/phase6/private-files/${created.id}`,
      headers: { "x-fixture-user-id": "owner-2" },
    });
    expect(strangerRead.statusCode).toBe(403);
    expect(strangerRead.json()).toMatchObject({
      error: { code: "FILE_ACCESS_DENIED" },
    });

    const invalidUpload = await server.inject({
      method: "POST",
      url: "/_wiring/phase6/private-files/upload",
      headers: {
        "content-type": "application/json",
        "x-fixture-user-id": "owner-1",
      },
      payload: JSON.stringify({
        fileName: "dot.png",
        mimeType: "image/jpeg",
        contentBase64: Buffer.from(TEST_PNG_BYTES).toString("base64"),
      }),
    });
    expect(invalidUpload.statusCode).toBe(400);
    expect(invalidUpload.json()).toMatchObject({
      error: { code: "FILE_VALIDATION_FAILED" },
    });

    await server.close();
  }, 30_000);
});
