import { describe, expect, it, vi } from "vitest";
import { pingDb } from "./db.health.js";

describe("pingDb", () => {
  it("resolves when execute succeeds", async () => {
    const db = { execute: vi.fn().mockResolvedValue(undefined) };
    await expect(pingDb(db as never)).resolves.toBeUndefined();
  });

  it("rejects when execute fails", async () => {
    const db = { execute: vi.fn().mockRejectedValue(new Error("connection refused")) };
    await expect(pingDb(db as never)).rejects.toThrow("connection refused");
  });
});
