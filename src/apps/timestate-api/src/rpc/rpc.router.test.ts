import type { TimestateApiRuntime } from "@/runtime/runtime.types";

import { describe, expect, it } from "vitest";

import { appPermissionPolicy } from "@/actions/actions.catalog.js";
import { rewriteLibraryUrl } from "@/rpc/rpc.library-compat.js";
import { createAppRouter, createMcpCompatibilityRouter } from "@/rpc/rpc.router";

function testRouterRuntime(): TimestateApiRuntime {
  const permissionPolicy = appPermissionPolicy;

  return {
    auth: {} as TimestateApiRuntime["auth"],
    env: {
      BETTER_AUTH_URL: "http://localhost:4001",
      TIMESTATE_WEB_ORIGIN: "http://localhost:4000",
      TIMESTATE_CONSOLE_ORIGIN: "http://localhost:4007",
      TIMESTATE_AUTH_ORIGIN: "http://localhost:4008",
    } as TimestateApiRuntime["env"],
    permissionPolicy,
  } as TimestateApiRuntime;
}

describe("appRouter", () => {
  it("mounts health and infrastructure domain routers, not bank", () => {
    const router = createAppRouter(testRouterRuntime());

    expect(router.health.db.ok).toBeDefined();
    expect(router.health.storage.ok).toBeDefined();
    expect(router.library.folderCreate).toBeDefined();
    expect(router.library.fileList).toBeDefined();
    expect(router.library.stats.files).toBeDefined();
    expect(router.stats.audits).toBeDefined();
    expect("privateFiles" in router).toBe(false);
    expect("bank" in router).toBe(false);
  });

  it("keeps MCP tools on the same canonical procedures", () => {
    const router = createAppRouter(testRouterRuntime());
    const mcpRouter = createMcpCompatibilityRouter(router);

    expect(mcpRouter.privateFiles.fileList["~orpc"].handler).toBe(
      router.library.fileList["~orpc"].handler,
    );
    expect(mcpRouter.stats.files["~orpc"].handler).toBe(
      router.library.stats.files["~orpc"].handler,
    );
    expect(mcpRouter.stats.audits["~orpc"].handler).toBe(router.stats.audits["~orpc"].handler);
    expect("library" in mcpRouter).toBe(false);
  });

  it("rewrites only Library compatibility paths and preserves query strings", () => {
    expect(rewriteLibraryUrl("/api/rest/files?name=a%20b")).toBe(
      "/api/rest/library/files?name=a%20b",
    );
    expect(rewriteLibraryUrl("/api/rest/stats/files")).toBe("/api/rest/library/stats/files");
    expect(rewriteLibraryUrl("/api/rpc/privateFiles/fileUpload")).toBe(
      "/api/rpc/library/fileUpload",
    );
    expect(rewriteLibraryUrl("/api/rpc/stats/tags")).toBe("/api/rpc/library/stats/tags");
    expect(rewriteLibraryUrl("/api/rest/stats/audits")).toBe("/api/rest/stats/audits");
    expect(rewriteLibraryUrl("/api/rest/library/files")).toBe("/api/rest/library/files");
    expect(rewriteLibraryUrl("/api/rest/files-other")).toBe("/api/rest/files-other");
  });
});
