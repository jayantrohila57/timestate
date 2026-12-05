import { describe, expect, it, vi } from "vitest";
import { pingQueue } from "./queue.health.js";

describe("pingQueue", () => {
  it("resolves when pg-boss schema is installed", async () => {
    const boss = { isInstalled: vi.fn().mockResolvedValue(true) };
    await expect(pingQueue(boss as never)).resolves.toBeUndefined();
  });

  it("rejects when schema is missing", async () => {
    const boss = { isInstalled: vi.fn().mockResolvedValue(false) };
    await expect(pingQueue(boss as never)).rejects.toThrow(/not installed/);
  });
});
