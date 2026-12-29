import type { FastifyInstance } from "fastify";
import type { TimestateApiRuntime } from "@/runtime/runtime.types.js";

import { Readable } from "node:stream";

import { z } from "zod";

import { downloadPrivateFileBytes } from "@timestate/module/file";

import { createTimestateRpcContext } from "@/rpc/rpc.context.js";

const params = z.object({ id: z.uuid() });

/** Vercel response streaming avoids the JSON/base64 response size limit. Bytes are already
 * owner-authorized, bounded and checksum-verified before the response starts. */
export function registerFileContentRoute(server: FastifyInstance, runtime: TimestateApiRuntime) {
  server.get("/api/files/:id/content", async (request, reply) => {
    reply.header("cache-control", "private, no-store");
    reply.header("x-content-type-options", "nosniff");
    const ctx = await createTimestateRpcContext(runtime, request);
    if (!ctx.user)
      return reply.code(401).send({
        status: "failed",
        message: "Sign in required",
        data: null,
        error: { code: "UNAUTHORIZED" },
      });
    const result = params.safeParse(request.params);
    if (!result.success)
      return reply.code(400).send({
        status: "failed",
        message: "Invalid file identifier",
        data: null,
        error: { code: "VALIDATION_FAILED" },
      });
    const response = await downloadPrivateFileBytes(ctx, result.data.id);
    if (response.status !== "success" || !response.data) {
      const code = response.error?.code;
      if (code === "NOT_FOUND" || code === "FILE_ACCESS_DENIED")
        return reply.code(404).send(response);
      if (code === "FORBIDDEN") return reply.code(403).send(response);
      return reply.code(503).send(response);
    }
    const { file, bytes } = response.data;
    const fileName = encodeURIComponent(file.fileName).replace(
      /[!'()*]/g,
      (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`,
    );
    reply.type("application/octet-stream");
    reply.header("content-disposition", `attachment; filename*=UTF-8''${fileName}`);
    return reply.send(
      Readable.from(
        (function* () {
          for (let start = 0; start < bytes.length; start += 64 * 1024)
            yield Buffer.from(bytes.subarray(start, start + 64 * 1024));
        })(),
      ),
    );
  });
}
