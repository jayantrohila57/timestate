import type { TimestateRpcContext } from "@timestate/packages-rpc";

import { describe, expect, it, vi } from "vitest";

import { ok } from "@timestate/packages-errors";

import * as dbRepository from "../db.repository.js";
import { okService } from "./ok.service.js";

describe("health.db.ok", () => {
  it("returns ok data when postgres ping succeeds", async () => {
    vi.spyOn(dbRepository.dbRepository, "ping").mockResolvedValue(ok(undefined));
    const ctx = { database: {} } as TimestateRpcContext;
    await expect(okService.check(ctx, {})).resolves.toEqual({
      status: "success",
      message: "",
      data: { ok: true },
      error: null,
    });
  });

  it("returns failed envelope body when postgres ping fails", async () => {
    vi.spyOn(dbRepository.dbRepository, "ping").mockResolvedValue({
      ok: false,
      problem: { code: "DB_PING_FAILED", message: "down" },
    });
    const ctx = { database: {} } as TimestateRpcContext;
    await expect(okService.check(ctx, {})).resolves.toEqual({
      status: "failed",
      message: "down",
      data: null,
      error: { code: "DB_PING_FAILED" },
    });
  });
});
