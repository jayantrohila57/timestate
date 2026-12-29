import type { TimestateRpcContext } from "@timestate/packages-rpc";

import { privateFilesAction } from "@timestate/module-private-files";

import { privateFilesService } from "../services/file.service.js";

/** Same owner and permission check as the JSON download procedure. */
export function downloadPrivateFileBytes(ctx: TimestateRpcContext, id: string) {
  return privateFilesAction(ctx, "download.file", id, () =>
    privateFilesService.readFileBytes(ctx, id),
  );
}
