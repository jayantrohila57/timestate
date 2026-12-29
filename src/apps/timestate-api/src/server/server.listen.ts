import type { TimestateApiRuntime } from "@/runtime/runtime.types";

import { startQueueJobConsumer } from "@timestate/feature/queue-jobs";
import { registerImportWorkflowWorker } from "@timestate/module/upload";
import { listenFastify } from "@timestate/packages/fastify";

import { createServer } from "@/server/server.client";

export async function startServer(runtime: TimestateApiRuntime): Promise<void> {
  const server = createServer(runtime);
  const consumer =
    runtime.env.QUEUE_PROVIDER === "pgboss"
      ? await startQueueJobConsumer({
          connectionString: runtime.env.DIRECT_DATABASE_URL ?? runtime.env.DATABASE_URL,
          db: runtime.database.db,
          registerDomainWorkers: (boss) => registerImportWorkflowWorker(boss, runtime),
          onError: (error) => runtime.logger.error({ err: error }, "queue consumer error"),
        })
      : undefined;
  if (consumer) runtime.logger.info("pg-boss probe and import consumers ready");
  runtime.addShutdownHook(async () => {
    try {
      await server.close();
    } finally {
      await consumer?.stop();
      if (consumer) runtime.logger.info("queue consumer stopped");
    }
  });
  try {
    await listenFastify(server, {
      port: runtime.env.PORT,
      host: runtime.env.HOSTNAME,
      logger: runtime.logger,
    });
  } catch (error) {
    await consumer
      ?.stop()
      .catch((stopError: unknown) =>
        runtime.logger.error({ err: stopError }, "queue consumer stop failed"),
      );
    throw error;
  }
}
