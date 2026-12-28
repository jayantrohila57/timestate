import { describe, expect, it, vi } from "vitest";

import { pingQueue } from "./queue.health.js";

describe("pingQueue", () => {
  it("returns ok when pg-boss schema is installed", async () => {
    const boss = { isInstalled: vi.fn().mockResolvedValue(true) };
    await expect(pingQueue(boss as never)).resolves.toEqual({ ok: true, value: undefined });
  });

  it("returns problem when schema is missing", async () => {
    const boss = { isInstalled: vi.fn().mockResolvedValue(false) };
    const result = await pingQueue(boss as never);
    expect(result).toEqual({
      ok: false,
      problem: {
        code: "QUEUE_SCHEMA_MISSING",
        message: "pg-boss schema is not installed (run startPgBoss first)",
      },
    });
  });
});
