import type { TimestateRpcContext } from "@timestate/packages-rpc";

import { privateFilesRepository as files } from "@timestate/module-private-files";
import { failed, success } from "@timestate/packages-errors";

import { taxonomyRepository as repo } from "../repositories/category.repository.js";
import { type Category, categories, categorySchema } from "../schema/category.schema.js";

const owner = (ctx: TimestateRpcContext) => {
  if (!ctx.user) throw new Error("Authenticated user required");
  return ctx.user.id;
};
const missing = () => failed("Record not found", { code: "NOT_FOUND" });
export const taxonomyService = {
  async categoriesList(ctx: TimestateRpcContext) {
    const counts = await repo.categoryCounts(ctx.database.db, owner(ctx));
    return success({
      items: categories.map((key) => ({
        key,
        count: counts.find((c) => c.category === key)?.count ?? 0,
      })),
      uncategorized: counts.find((c) => c.category === null)?.count ?? 0,
    });
  },
  async categoryGet(ctx: TimestateRpcContext, id: string) {
    if (!(await files.findFile(ctx.database.db, owner(ctx), id))) return missing();
    const row = await repo.category(ctx.database.db, owner(ctx), id);
    return success({ fileId: id, category: row ? categorySchema.parse(row.category) : null });
  },
  async categorySet(ctx: TimestateRpcContext, id: string, category: Category | null) {
    const ownerId = owner(ctx);
    return files.transaction(ctx.database, ownerId, async (tx) => {
      if (!(await files.findFile(tx, ownerId, id))) return missing();
      await repo.setCategory(tx, ownerId, id, category);
      return success({ fileId: id, category });
    });
  },
};
