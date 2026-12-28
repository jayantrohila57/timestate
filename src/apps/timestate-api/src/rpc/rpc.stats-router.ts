import { activityStatsProcedure } from "@timestate/module/activity";
import { auditStatsProcedure } from "@timestate/module/audit";
import { authStatsProcedure } from "@timestate/module/auth";
import { categoryStatsProcedure } from "@timestate/module/category";
import { fileStatsProcedure } from "@timestate/module/file";
import { folderStatsProcedure } from "@timestate/module/folder";
import { metadataStatsProcedure } from "@timestate/module/metadata";
import { notificationsStatsProcedure } from "@timestate/module/notifications";
import { tagStatsProcedure } from "@timestate/module/tag";
import { uploadStatsProcedure } from "@timestate/module/upload";
import { rpcBase } from "@timestate/packages/rpc";

/** All metrics are owned by their resource modules; this layer only composes them. */
export function createLibraryStatsRouter() {
  return rpcBase.router({
    files: fileStatsProcedure(),
    folders: folderStatsProcedure(),
    uploads: uploadStatsProcedure(),
    categories: categoryStatsProcedure(),
    tags: tagStatsProcedure(),
    metadata: metadataStatsProcedure(),
  });
}

export function createStatsRouter() {
  return rpcBase.router({
    activities: activityStatsProcedure(),
    notifications: notificationsStatsProcedure(),
    auth: authStatsProcedure(),
    audits: auditStatsProcedure(),
  });
}
