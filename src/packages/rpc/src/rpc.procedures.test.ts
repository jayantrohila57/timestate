import type { TimestateRpcContext } from "./rpc.types.js";

import { call } from "@orpc/server";
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { rpcProcedureInput, timestateResponseSchema } from "@timestate/packages-errors";

import { runEnvelope } from "./rpc.envelope.js";
import { authenticatedProcedure, publicProcedure } from "./rpc.procedures.js";

const policyStubs = {
  actionRegistry: {
    has: () => true,
    require: () => ({ id: "test.action", audit: false }),
  },
  permissionPolicy: { can: () => true },
  auditRecorder: { record: vi.fn().mockResolvedValue(false) },
  eventBus: { publish: vi.fn() },
};

function baseContext(overrides?: Partial<TimestateRpcContext>): TimestateRpcContext {
  return {
    env: {},
    logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() } as never,
    database: {} as never,
    s3: { send: vi.fn() } as never,
    objectStorage: {
      bucket: "b",
      ensureBucket: vi.fn(),
      ping: vi.fn(),
      putObject: vi.fn(),
      getObjectBody: vi.fn(),
      deleteObject: vi.fn(),
      objectExists: vi.fn(),
      listObjectKeys: vi.fn(),
    },
    ollama: { baseUrl: "http://localhost:4006" },
    user: null,
    requestId: "test-id",
    headers: { "x-test": "1" },
    display: { locale: "en-IN" },
    localizeError: (_code, fallback) => fallback,
    ...policyStubs,
    ...overrides,
  };
}

describe("authenticatedProcedure", () => {
  it("returns unauthorized envelope when user is null", async () => {
    const dataSchema = z.object({ secret: z.literal(true) });
    const procedureInput = rpcProcedureInput({ body: z.object({}) });
    const route = authenticatedProcedure
      .input(procedureInput.clientSchema)
      .output(timestateResponseSchema(dataSchema))
      .handler(({ context, input }) =>
        runEnvelope(context, { procedure: "test.secret" }, procedureInput, input, async () => ({
          secret: true as const,
        })),
      );

    await expect(call(route, {}, { context: baseContext() })).resolves.toEqual({
      status: "failed",
      message: "Unauthorized",
      data: null,
      error: { code: "UNAUTHORIZED" },
    });
  });

  it("localizes unauthorized message from context", async () => {
    const dataSchema = z.object({ secret: z.literal(true) });
    const procedureInput = rpcProcedureInput({ body: z.object({}) });
    const route = authenticatedProcedure
      .input(procedureInput.clientSchema)
      .output(timestateResponseSchema(dataSchema))
      .handler(({ context, input }) =>
        runEnvelope(context, { procedure: "test.secret" }, procedureInput, input, async () => ({
          secret: true as const,
        })),
      );

    const hindiUnauthorized = "जारी रखने के लिए कृपया साइन इन करें।";

    await expect(
      call(
        route,
        {},
        {
          context: baseContext({
            localizeError: (code, fallback) =>
              code === "UNAUTHORIZED" ? hindiUnauthorized : fallback,
          }),
        },
      ),
    ).resolves.toMatchObject({
      status: "failed",
      message: hindiUnauthorized,
      error: { code: "UNAUTHORIZED" },
    });
  });
});

describe("publicProcedure", () => {
  it("runs enveloped handler without throw", async () => {
    const dataSchema = z.object({ pong: z.literal(true) });
    const procedureInput = rpcProcedureInput({ body: z.object({}) });
    const route = publicProcedure
      .input(procedureInput.clientSchema)
      .output(timestateResponseSchema(dataSchema))
      .handler(({ context, input }) =>
        runEnvelope(context, { procedure: "test.pong" }, procedureInput, input, async (req) => {
          expect(req.headers).toEqual({ "x-test": "1" });
          return { pong: true as const };
        }),
      );

    await expect(call(route, {}, { context: baseContext() })).resolves.toEqual({
      status: "success",
      message: "Request completed successfully.",
      data: { pong: true },
      error: null,
    });
  });
});
