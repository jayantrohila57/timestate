import { createPermissionPolicy } from "@timestate/feature/permissions";
import { bankActionRegistry, bankRoles } from "@timestate/module/bank";
import { describe, expect, it } from "vitest";
import { createAppRouter } from "@/rpc/rpc.router";
import type { TimestateApiRuntime } from "@/runtime/runtime.types";

function testRouterRuntime(): TimestateApiRuntime {
  const permissionPolicy = createPermissionPolicy({
    registry: bankActionRegistry,
    roles: bankRoles,
  });

  return {
    auth: {} as TimestateApiRuntime["auth"],
    env: {
      BETTER_AUTH_URL: "http://localhost:4001",
      TIMESTATE_WEB_ORIGIN: "http://localhost:4000",
      TIMESTATE_CONSOLE_ORIGIN: "http://localhost:4007",
    } as TimestateApiRuntime["env"],
    permissionPolicy,
  } as TimestateApiRuntime;
}

describe("appRouter", () => {
  it("mounts module/health on health and bank domain router", () => {
    const router = createAppRouter(testRouterRuntime());

    expect(router.health.db.ok).toBeDefined();
    expect(router.health.storage.ok).toBeDefined();
    expect(router.bank.create).toBeDefined();
    expect(router.bank.list).toBeDefined();
  });
});
