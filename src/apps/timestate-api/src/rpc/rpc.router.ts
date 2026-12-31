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

import { createFinanceRouter } from "./rpc.finance-router.js";
import { createLibraryStatsRouter, createStatsRouter } from "./rpc.stats-router.js";

export function createAppRouter(runtime: TimestateApiRuntime) {
  return rpcBase.router({
    auth: createAuthRpcRouter(runtime.auth, runtime.env.BETTER_AUTH_URL, {
      clientOrigins: timestateApiBrowserOrigins(runtime.env),
      providers: {
        google: Boolean(runtime.env.GOOGLE_CLIENT_ID && runtime.env.GOOGLE_CLIENT_SECRET),
        github: Boolean(runtime.env.GITHUB_CLIENT_ID && runtime.env.GITHUB_CLIENT_SECRET),
        magicLink:
          (runtime.env.NODE_ENV === "production" &&
            Boolean(runtime.env.RESEND_API_KEY && runtime.env.AUTH_EMAIL_FROM)) ||
          (runtime.env.NODE_ENV === "development" &&
            Boolean(runtime.env.AUTH_DEV_MAGIC_LINK_EMAIL)),
      },
    }),
    health: healthRouter,
    finance: createFinanceRouter(),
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
  const { library: _library, stats, finance: _finance, ...other } = router;
  return rpcBase.router({
    ...other,
    privateFiles: rpcBase.router(libraryProcedures),
    stats: rpcBase.router({ ...stats, ...libraryStats }),
  });
}
