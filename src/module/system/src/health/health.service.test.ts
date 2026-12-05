import type { TimestateRpcContext } from "@timestate/packages-rpc";
import { describe, expect, it, vi } from "vitest";
import * as healthRepository from "./health.repository.js";
import { healthService } from "./health.service.js";

describe("healthService", () => {
  it("returns ok when repositories succeed", async () => {
    vi.spyOn(healthRepository.healthRepository, "pingDatabase").mockResolvedValue(undefined);
    vi.spyOn(healthRepository.healthRepository, "pingStorage").mockResolvedValue(undefined);

    const ctx = {
      database: {} as TimestateRpcContext["database"],
      s3: {} as TimestateRpcContext["s3"],
    } as TimestateRpcContext;

    await expect(healthService.check(ctx)).resolves.toEqual({ ok: true });
  });
});
