import { createLogger } from "@timestate/packages/logger";
import { loadWebEnv } from "@/env.js";
import { createWebServer } from "@/server.js";

export function main(): void {
  const env = loadWebEnv();
  const logger = createLogger({ name: "web", level: env.LOG_LEVEL });
  createWebServer(env).listen(env.PORT, () => {
    logger.info({ port: env.PORT }, "listening");
  });
}

void main();
