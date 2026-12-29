import { createLogger } from "@timestate/packages/logger";

import { main } from "@/main";

const bootstrapLogger = createLogger({ name: "timestate-api", level: "error" });

try {
  if (process.env["VERCEL"] === "1") {
    await import("./vercel.js");
  } else {
    await main();
  }
} catch (err: unknown) {
  bootstrapLogger.fatal({ err }, "startup failed");
  process.exit(1);
}
