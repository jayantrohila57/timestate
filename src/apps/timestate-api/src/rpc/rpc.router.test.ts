import { describe, expect, it } from "vitest";
import { appRouter } from "@/rpc/rpc.router";

describe("appRouter", () => {
  it("mounts module/health on health", () => {
    expect(appRouter.health.db.ok).toBeDefined();
    expect(appRouter.health.storage.ok).toBeDefined();
  });
});
