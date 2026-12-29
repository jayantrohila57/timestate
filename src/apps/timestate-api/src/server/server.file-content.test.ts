import type { TimestateApiRuntime } from "@/runtime/runtime.types.js";

import Fastify from "fastify";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ ctx: vi.fn(), download: vi.fn() }));
vi.mock("@/rpc/rpc.context.js", () => ({ createTimestateRpcContext: mocks.ctx }));
vi.mock("@timestate/module/file", () => ({ downloadPrivateFileBytes: mocks.download }));

import { registerFileContentRoute } from "./server.file-content.js";

const path = "/api/files/550e8400-e29b-41d4-a716-446655440000/content";
beforeEach(() => {
  vi.resetAllMocks();
  mocks.ctx.mockResolvedValue({ user: { id: "owner" } });
});

describe("binary private download", () => {
  it("streams a verified 6 MiB file with private response headers", async () => {
    const bytes = Buffer.alloc(6 * 1024 * 1024, 17);
    mocks.download.mockResolvedValue({
      status: "success",
      data: { file: { fileName: "synthetic.pdf" }, bytes },
    });
    const server = Fastify();
    registerFileContentRoute(server, {} as TimestateApiRuntime);
    try {
      const response = await server.inject({ method: "GET", url: path });
      expect(response.statusCode).toBe(200);
      expect(response.rawPayload.equals(bytes)).toBe(true);
      expect(response.headers["cache-control"]).toBe("private, no-store");
      expect(response.headers["content-type"]).toBe("application/octet-stream");
      expect(response.headers["content-disposition"]).toContain("attachment;");
      expect(mocks.download).toHaveBeenCalledWith(
        { user: { id: "owner" } },
        "550e8400-e29b-41d4-a716-446655440000",
      );
    } finally {
      await server.close();
    }
  });
  it("denies nonexistent or non-owner files without returning any bytes", async () => {
    mocks.download.mockResolvedValue({
      status: "failed",
      message: "Record not found",
      data: null,
      error: { code: "NOT_FOUND" },
    });
    const server = Fastify();
    registerFileContentRoute(server, {} as TimestateApiRuntime);
    try {
      const response = await server.inject({ method: "GET", url: path });
      expect(response.statusCode).toBe(404);
      expect(response.json()).toMatchObject({ status: "failed", data: null });
      expect(response.headers["cache-control"]).toBe("private, no-store");
    } finally {
      await server.close();
    }
  });
});
