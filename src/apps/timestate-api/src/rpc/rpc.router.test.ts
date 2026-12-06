import type { ApiHostRuntime } from "@timestate/feature/api-host";
import { describe, expect, it } from "vitest";
import { createAppRouter } from "@/rpc/rpc.router";

describe("appRouter", () => {
  it("mounts module/health on health", () => {
    const router = createAppRouter({
      auth: {} as ApiHostRuntime["auth"],
      env: { BETTER_AUTH_URL: "http://localhost:4001" } as ApiHostRuntime["env"],
    });

    expect(router.health.db.ok).toBeDefined();
    expect(router.health.storage.ok).toBeDefined();
  });
});
