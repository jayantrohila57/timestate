import { createLogger } from "@timestate/packages/logger";

import { main } from "@/main";

const bootstrapLogger = createLogger({ name: "timestate-api", level: "error" });

try {
  main();
} catch (err: unknown) {
  bootstrapLogger.fatal({ err }, "startup failed");
  process.exit(1);
}
