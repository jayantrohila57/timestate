import type { IncomingMessage, ServerResponse } from "node:http";

import { getTimestateApiRuntime } from "./runtime/runtime.client.js";
import { createServer } from "./server/server.client.js";

let ready: Promise<ReturnType<typeof createServer>> | undefined;

/** Vercel owns the listener; reuse a ready Fastify instance across invocations. */
function getServer() {
  ready ??= Promise.resolve().then(async () => {
    const runtime = getTimestateApiRuntime({ rootDir: process.cwd() });
    if (runtime.env.QUEUE_PROVIDER !== "vercel" || runtime.env.OBJECT_STORAGE_PROVIDER !== "blob") {
      throw new Error("Vercel requires cloud storage and managed queue processing");
    }
    const server = createServer(runtime);
    await server.ready();
    return server;
  });
  return ready;
}

export default async function handler(request: IncomingMessage, response: ServerResponse) {
  try {
    const server = await getServer();
    await new Promise<void>((resolve, reject) => {
      response.once("finish", resolve);
      response.once("close", resolve);
      response.once("error", reject);
      server.routing(request, response);
    });
  } catch {
    if (!response.headersSent) {
      response.writeHead(503, { "content-type": "application/json", "cache-control": "no-store" });
      response.end(
        JSON.stringify({
          status: "error",
          message: "API unavailable",
          data: null,
          error: { code: "SERVICE_UNAVAILABLE" },
        }),
      );
    } else if (!response.writableEnded) {
      response.end();
    }
  }
}
