import type { TimestateApiRuntime } from "@/runtime/runtime.types";

import { describe, expect, it } from "vitest";

import { appPermissionPolicy } from "@/actions/actions.catalog.js";
import { createAppRouter } from "@/rpc/rpc.router";

function testRouterRuntime(): TimestateApiRuntime {
  const permissionPolicy = appPermissionPolicy;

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
  it("mounts health and infrastructure domain routers, not bank", () => {
    const router = createAppRouter(testRouterRuntime());

    expect(router.health.db.ok).toBeDefined();
    expect(router.health.storage.ok).toBeDefined();
    expect(router.privateFiles.folderCreate).toBeDefined();
    expect(router.privateFiles.fileList).toBeDefined();
    expect("bank" in router).toBe(false);
  });
});
