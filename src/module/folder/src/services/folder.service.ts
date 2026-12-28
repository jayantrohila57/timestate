import type { FolderBody, ListFilter, UpdateFolder } from "@timestate/module-private-files/schemas";
import type { TimestateRpcContext } from "@timestate/packages-rpc";

import { randomUUID } from "node:crypto";

import {
  type PrivateFilesExecutor,
  privateFilesRepository as repo,
  toFolderRecord,
} from "@timestate/module-private-files";
import { failed, success } from "@timestate/packages-errors";

import { folderRepository } from "../repositories/folder.repository.js";

const notFound = () => failed("Record not found", { code: "NOT_FOUND" });
const invalid = (message: string) => failed(message, { code: "VALIDATION_FAILED" });
const owner = (ctx: TimestateRpcContext) => {
  if (!ctx.user) throw new Error("Authenticated user required");
  return ctx.user.id;
};
async function folderValid(db: PrivateFilesExecutor, ownerId: string, folderId?: string | null) {
  return folderId == null || (await repo.findFolder(db, ownerId, folderId)) !== undefined;
}
async function requireSystemParent(
  db: PrivateFilesExecutor,
  ownerId: string,
  folderId: string | null | undefined,
  movingId?: string,
) {
  if (!folderId) return invalid("Choose a folder under a system root");
  const seen = new Set<string>(movingId ? [movingId] : []);
  let parent: string | null = folderId;
  while (parent !== null) {
    if (seen.has(parent)) return invalid("A folder cannot be moved into itself or its descendants");
    seen.add(parent);
    const row = await repo.findFolder(db, ownerId, parent);
    if (!row) return notFound();
    if (row.parentId === null)
      return row.systemKey === null ? invalid("Choose a folder under a system root") : undefined;
    parent = row.parentId;
  }
  return invalid("Choose a folder under a system root");
}

async function ensureSystemRoots(
  ctx: TimestateRpcContext,
  db: PrivateFilesExecutor,
  ownerId: string,
) {
  const conflicts = await folderRepository.ensureSystemRoots(db, ownerId);
  if (conflicts.length > 0)
    ctx.logger.warn(
      { systemKeys: conflicts },
      "Library system-folder provisioning skipped ambiguous roots",
    );
}

export const privateFilesService = {
  async createFolder(ctx: TimestateRpcContext, body: FolderBody) {
    const ownerId = owner(ctx);
    return repo.transaction(ctx.database, ownerId, async (tx) => {
      await ensureSystemRoots(ctx, tx, ownerId);
      const parentError = await requireSystemParent(tx, ownerId, body.parentId);
      if (parentError) return parentError;
      return success(
        toFolderRecord(
          await repo.insertFolder(tx, {
            id: randomUUID(),
            ownerId,
            name: body.name,
            parentId: body.parentId ?? null,
          }),
        ),
      );
    });
  },
  async listFolders(ctx: TimestateRpcContext, filter: ListFilter) {
    const ownerId = owner(ctx);
    return repo.transaction(ctx.database, ownerId, async (tx) => {
      await ensureSystemRoots(ctx, tx, ownerId);
      if (!(await folderValid(tx, ownerId, filter.folderId))) return notFound();
      return success(await folderRepository.listFolders(tx, ownerId, filter));
    });
  },
  async getFolder(ctx: TimestateRpcContext, id: string) {
    const ownerId = owner(ctx);
    return repo.transaction(ctx.database, ownerId, async (tx) => {
      await ensureSystemRoots(ctx, tx, ownerId);
      const row = await repo.findFolder(tx, ownerId, id);
      return row ? success(toFolderRecord(row)) : notFound();
    });
  },
  async updateFolder(ctx: TimestateRpcContext, id: string, body: UpdateFolder) {
    const ownerId = owner(ctx);
    return repo.transaction(ctx.database, ownerId, async (tx) => {
      const current = await repo.findFolder(tx, ownerId, id);
      if (!current) return notFound();
      if (current.systemKey !== null) return invalid("System folders cannot be renamed or moved");
      if (body.name !== undefined && body.name !== current.name)
        return invalid("Folder names cannot be changed");
      if (body.parentId !== undefined) {
        const parentError = await requireSystemParent(tx, ownerId, body.parentId, id);
        if (parentError) return parentError;
      }
      const row = await folderRepository.updateFolder(tx, ownerId, id, {
        ...(body.parentId === undefined ? {} : { parentId: body.parentId }),
      });
      return row ? success(toFolderRecord(row)) : notFound();
    });
  },
  async deleteFolder(ctx: TimestateRpcContext, id: string) {
    const ownerId = owner(ctx);
    return repo.transaction(ctx.database, ownerId, async (tx) => {
      const current = await repo.findFolder(tx, ownerId, id);
      if (!current) return notFound();
      if (current.systemKey !== null) return invalid("System folders cannot be deleted");
      if (!(await folderRepository.folderEmpty(tx, ownerId, id)))
        return invalid("Folder must be empty before deletion");
      const row = await folderRepository.updateFolder(tx, ownerId, id, { deletedAt: new Date() });
      return row ? success({ id, deleted: true as const }) : notFound();
    });
  },
};
