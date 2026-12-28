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
export const privateFilesService = {
  async createFolder(ctx: TimestateRpcContext, body: FolderBody) {
    const ownerId = owner(ctx);
    return repo.transaction(ctx.database, ownerId, async (tx) => {
      if (!(await folderValid(tx, ownerId, body.parentId))) return notFound();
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
    if (!(await folderValid(ctx.database.db, owner(ctx), filter.folderId))) return notFound();
    return success(await folderRepository.listFolders(ctx.database.db, owner(ctx), filter));
  },
  async getFolder(ctx: TimestateRpcContext, id: string) {
    const row = await repo.findFolder(ctx.database.db, owner(ctx), id);
    return row ? success(toFolderRecord(row)) : notFound();
  },
  async updateFolder(ctx: TimestateRpcContext, id: string, body: UpdateFolder) {
    const ownerId = owner(ctx);
    return repo.transaction(ctx.database, ownerId, async (tx) => {
      const current = await repo.findFolder(tx, ownerId, id);
      if (!current) return notFound();
      if (body.parentId !== undefined) {
        const seen = new Set<string>([id]);
        let parent = body.parentId;
        while (parent !== null) {
          if (seen.has(parent))
            return invalid("A folder cannot be moved into itself or its descendants");
          seen.add(parent);
          const row = await repo.findFolder(tx, ownerId, parent);
          if (!row) return notFound();
          parent = row.parentId;
        }
      }
      const row = await folderRepository.updateFolder(tx, ownerId, id, {
        ...(body.name === undefined ? {} : { name: body.name }),
        ...(body.parentId === undefined ? {} : { parentId: body.parentId }),
      });
      return row ? success(toFolderRecord(row)) : notFound();
    });
  },
  async deleteFolder(ctx: TimestateRpcContext, id: string) {
    const ownerId = owner(ctx);
    return repo.transaction(ctx.database, ownerId, async (tx) => {
      if (!(await repo.findFolder(tx, ownerId, id))) return notFound();
      if (!(await folderRepository.folderEmpty(tx, ownerId, id)))
        return invalid("Folder must be empty before deletion");
      const row = await folderRepository.updateFolder(tx, ownerId, id, { deletedAt: new Date() });
      return row ? success({ id, deleted: true as const }) : notFound();
    });
  },
};
