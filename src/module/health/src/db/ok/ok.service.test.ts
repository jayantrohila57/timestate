import type { TimestateRpcContext } from "@timestate/packages-rpc";
import { describe, expect, it, vi } from "vitest";
import * as dbRepository from "../db.repository.js";
import { okService } from "./ok.service.js";

describe("health.db.ok", () => {
  it("returns ok when postgres ping succeeds", async () => {
    vi.spyOn(dbRepository.dbRepository, "ping").mockResolvedValue(undefined);
    const ctx = { database: {} } as TimestateRpcContext;
    await expect(okService.check(ctx)).resolves.toEqual({ ok: true });
  });
});
