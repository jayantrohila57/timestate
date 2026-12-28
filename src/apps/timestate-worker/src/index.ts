import { createLogger } from "@timestate/packages/logger";

import { main } from "./main.js";

const bootstrapLogger = createLogger({ name: "worker", level: "error" });

void main().catch((err: unknown) => {
  bootstrapLogger.fatal({ err }, "startup failed");
  process.exit(1);
});
