import { getTimestateApiRuntime } from "./runtime/runtime.client.js";
import { createServer } from "./server/server.client.js";

// Native Fastify Function entrypoint; intentionally never starts the local pg-boss consumer.
const runtime = getTimestateApiRuntime({ rootDir: process.cwd() });
if (runtime.env.QUEUE_PROVIDER !== "vercel" || runtime.env.OBJECT_STORAGE_PROVIDER !== "blob") {
  throw new Error("Vercel requires cloud storage and managed queue processing");
}
const server = createServer(runtime);
await server.listen({ port: runtime.env.PORT, host: runtime.env.HOSTNAME });
