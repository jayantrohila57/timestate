import type { ApiHostRuntime } from "@timestate/feature/api-host";
import { listenFastify } from "@timestate/packages/fastify";
import { createServer } from "@/server/server.client";

export function startServer(runtime: ApiHostRuntime): void {
  const server = createServer(runtime);

  void listenFastify(server, {
    port: runtime.env.PORT,
    host: runtime.env.HOSTNAME,
    logger: runtime.logger,
  }).catch((err: unknown) => {
    runtime.logger.fatal({ err }, "listen failed");
    process.exit(1);
  });
}
