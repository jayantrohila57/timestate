import { describe, expect, it, vi } from "vitest";

import { pingDb } from "./db.health.js";

describe("pingDb", () => {
  it("returns ok when execute succeeds", async () => {
    const db = { execute: vi.fn().mockResolvedValue(undefined) };
    await expect(pingDb(db as never)).resolves.toEqual({ ok: true, value: undefined });
  });

  it("returns problem when execute fails", async () => {
    const db = { execute: vi.fn().mockRejectedValue(new Error("connection refused")) };
    const result = await pingDb(db as never);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.problem.code).toBe("DB_PING_FAILED");
    }
  });
});
