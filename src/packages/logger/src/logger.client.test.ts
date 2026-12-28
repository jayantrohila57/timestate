import { describe, expect, it } from "vitest";

import { createLogger } from "./logger.client.js";

describe("createLogger", () => {
  it("returns a pino logger with the given name and level", () => {
    const logger = createLogger({ name: "test", level: "warn" });
    expect(logger.level).toBe("warn");
    expect(logger.isLevelEnabled("info")).toBe(false);
  });
});
