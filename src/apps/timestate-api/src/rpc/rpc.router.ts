import type { TimestateApiRuntime } from "@/runtime/runtime.types.js";

import { activityRoutes } from "@timestate/module/activity";
import { createAdminRouter } from "@timestate/module/admin";
import { auditRoutes } from "@timestate/module/audit";
import { createAuthRpcRouter } from "@timestate/module/auth";
import { categoryRoutes } from "@timestate/module/category";
import { fileRoutes } from "@timestate/module/file";
import { folderRoutes } from "@timestate/module/folder";
import { healthRouter } from "@timestate/module/health";
import { metadataRoutes } from "@timestate/module/metadata";
import { createNotificationsRouter } from "@timestate/module/notifications";
import { tagRoutes } from "@timestate/module/tag";
import { uploadRoutes } from "@timestate/module/upload";
import { timestateApiBrowserOrigins } from "@timestate/packages/config";
import { rpcBase } from "@timestate/packages/rpc";

import { createLibraryStatsRouter, createStatsRouter } from "./rpc.stats-router.js";

export function createAppRouter(runtime: TimestateApiRuntime) {
  return rpcBase.router({
    auth: createAuthRpcRouter(runtime.auth, runtime.env.BETTER_AUTH_URL, {
      clientOrigins: timestateApiBrowserOrigins(runtime.env),
    }),
    health: healthRouter,
    library: rpcBase.router({
      ...fileRoutes(),
      ...folderRoutes(),
      ...uploadRoutes(),
      ...metadataRoutes(),
      ...categoryRoutes(),
      ...tagRoutes(),
      stats: createLibraryStatsRouter(),
    }),
    activity: rpcBase.router({ ...activityRoutes(), ...auditRoutes() }),
    notifications: createNotificationsRouter(),
    stats: createStatsRouter(),
    admin: createAdminRouter(runtime.permissionPolicy),
  });
}

export type AppRouter = ReturnType<typeof createAppRouter>;

/** Keep established MCP wire names while using the exact canonical domain procedures. */
export function createMcpCompatibilityRouter(router: AppRouter) {
  const { stats: libraryStats, ...libraryProcedures } = router.library;
  const { library: _library, stats, ...other } = router;
  return rpcBase.router({
    ...other,
    privateFiles: rpcBase.router(libraryProcedures),
    stats: rpcBase.router({ ...stats, ...libraryStats }),
  });
}
