import type { TimestateProblem } from "@timestate/packages-errors";
import type { FastifyInstance } from "@timestate/packages-fastify";
import type { createPrivateFileService } from "../core/private-files.service.js";

import { z } from "zod";

import { isFail } from "@timestate/packages-errors";

type PrivateFileService = ReturnType<typeof createPrivateFileService>;

const fixtureUserHeader = "x-fixture-user-id";

const uploadBodySchema = z.object({
  fileName: z.string().min(1),
  mimeType: z.string().min(1),
  contentBase64: z.string().min(1),
});

function problemStatus(problem: TimestateProblem): number {
  switch (problem.code) {
    case "FILE_VALIDATION_FAILED":
      return 400;
    case "FILE_ACCESS_DENIED":
      return 403;
    case "FILE_NOT_FOUND":
      return 404;
    default:
      return 500;
  }
}

function readFixtureUserId(headers: Record<string, string | string[] | undefined>): string | null {
  const raw = headers[fixtureUserHeader];
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (value === undefined || value.trim().length === 0) {
    return null;
  }
  return value.trim();
}

export const privateFilesWiringBasePath = "/_wiring/phase6/private-files";

export type RegisterPrivateFilesWiringHarnessOptions = {
  readonly service: PrivateFileService;
};

type WiringRequest = {
  headers: Record<string, string | string[] | undefined>;
  body: unknown;
  params: unknown;
};

type WiringReply = {
  status(code: number): { send(payload: unknown): unknown };
};

/** Phase-6 isolated HTTP entry point — not mounted on `timestate-api` until core integration. */
export async function registerPrivateFilesWiringHarness(
  server: FastifyInstance,
  options: RegisterPrivateFilesWiringHarnessOptions,
): Promise<void> {
  const { service } = options;
  const base = privateFilesWiringBasePath;

  server.post(`${base}/upload`, async (request: WiringRequest, reply: WiringReply) => {
    const requesterId = readFixtureUserId(request.headers);
    if (requesterId === null) {
      return reply.status(401).send({
        error: { code: "FIXTURE_USER_REQUIRED", message: `Missing ${fixtureUserHeader} header` },
      });
    }

    const parsed = uploadBodySchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        error: { code: "INVALID_INPUT", message: "Invalid upload payload" },
      });
    }

    let bytes: Uint8Array;
    try {
      bytes = Uint8Array.from(Buffer.from(parsed.data.contentBase64, "base64"));
    } catch {
      return reply.status(400).send({
        error: { code: "INVALID_INPUT", message: "contentBase64 must be valid base64" },
      });
    }

    const result = await service.upload({
      ownerId: requesterId,
      fileName: parsed.data.fileName,
      declaredMimeType: parsed.data.mimeType,
      body: bytes,
    });

    if (isFail(result)) {
      return reply.status(problemStatus(result.problem)).send({ error: result.problem });
    }

    return reply.status(201).send({
      id: result.value.id,
      fileName: result.value.fileName,
      mimeType: result.value.mimeType,
      sizeBytes: result.value.sizeBytes,
      sha256Hex: result.value.sha256Hex,
    });
  });

  server.get(`${base}/:fileId`, async (request: WiringRequest, reply: WiringReply) => {
    const requesterId = readFixtureUserId(request.headers);
    if (requesterId === null) {
      return reply.status(401).send({
        error: { code: "FIXTURE_USER_REQUIRED", message: `Missing ${fixtureUserHeader} header` },
      });
    }

    const params = z.object({ fileId: z.string().uuid() }).safeParse(request.params);
    if (!params.success) {
      return reply.status(400).send({
        error: { code: "INVALID_INPUT", message: "fileId must be a UUID" },
      });
    }

    const result = await service.read({
      requesterId,
      fileId: params.data.fileId,
    });

    if (isFail(result)) {
      return reply.status(problemStatus(result.problem)).send({ error: result.problem });
    }

    const { record, body } = result.value;
    return reply.status(200).send({
      id: record.id,
      fileName: record.fileName,
      mimeType: record.mimeType,
      sizeBytes: record.sizeBytes,
      sha256Hex: record.sha256Hex,
      contentBase64: Buffer.from(body).toString("base64"),
    });
  });
}
