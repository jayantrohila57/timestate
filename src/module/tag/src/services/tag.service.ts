import type { TimestateRpcContext } from "@timestate/packages-rpc";

import { randomUUID } from "node:crypto";

import { privateFilesRepository as files } from "@timestate/module-private-files";
import { failed, success } from "@timestate/packages-errors";

import { taxonomyRepository as repo, toTag } from "../repositories/tag.repository.js";

const owner = (ctx: TimestateRpcContext) => {
  if (!ctx.user) throw new Error("Authenticated user required");
  return ctx.user.id;
};
const missing = () => failed("Record not found", { code: "NOT_FOUND" });
const duplicate = () => failed("Tag already exists", { code: "VALIDATION_FAILED" });
const normalize = (name: string) => name.normalize("NFKC").trim().toLowerCase();
export const taxonomyService = {
  async tagsList(ctx: TimestateRpcContext) {
    return success({ items: (await repo.tags(ctx.database.db, owner(ctx))).map(toTag) });
  },
  async tagsCreate(ctx: TimestateRpcContext, name: string) {
    const ownerId = owner(ctx);
    return files.transaction(ctx.database, ownerId, async (tx) => {
      if (await repo.findName(tx, ownerId, normalize(name))) return duplicate();
      const row = await repo.createTag(tx, {
        id: randomUUID(),
        ownerId,
        name,
        normalizedName: normalize(name),
      });
      if (!row) throw new Error("Tag insert returned no row");
      return success(toTag(row));
    });
  },
  async tagsUpdate(ctx: TimestateRpcContext, id: string, name: string) {
    const ownerId = owner(ctx);
    return files.transaction(ctx.database, ownerId, async (tx) => {
      if (!(await repo.tag(tx, ownerId, id))) return missing();
      const existing = await repo.findName(tx, ownerId, normalize(name));
      if (existing && existing.id !== id) return duplicate();
      const row = await repo.updateTag(tx, ownerId, id, name, normalize(name));
      return row ? success(toTag(row)) : missing();
    });
  },
  async tagsDelete(ctx: TimestateRpcContext, id: string) {
    const row = await files.transaction(ctx.database, owner(ctx), (tx) =>
      repo.deleteTag(tx, owner(ctx), id),
    );
    return row ? success({ id, deleted: true as const }) : missing();
  },
  async fileTagsGet(ctx: TimestateRpcContext, id: string) {
    if (!(await files.findFile(ctx.database.db, owner(ctx), id))) return missing();
    return success({ fileId: id, tags: await repo.tagsForFile(ctx.database.db, owner(ctx), id) });
  },
  async fileTagsSet(ctx: TimestateRpcContext, id: string, tagIds: string[]) {
    const ownerId = owner(ctx);
    return files.transaction(ctx.database, ownerId, async (tx) => {
      if (!(await files.findFile(tx, ownerId, id))) return missing();
      if ((await repo.ownedTags(tx, ownerId, tagIds)).length !== tagIds.length) return missing();
      await repo.replaceTags(tx, ownerId, id, tagIds);
      return success({ fileId: id, tags: await repo.tagsForFile(tx, ownerId, id) });
    });
  },
};
