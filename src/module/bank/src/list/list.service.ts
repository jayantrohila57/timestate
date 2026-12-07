import { success, type TimestateResponse } from "@timestate/packages-errors";
import type { TimestateRpcContext } from "@timestate/packages-rpc";
import { bankRepository } from "../bank.repository.js";
import { callerIsAdmin, toBankRecord } from "../bank.utils.js";
import type { ListBanksData, ListBanksInput } from "./list.schema.js";

export const listBanksService = {
  async list(
    ctx: TimestateRpcContext,
    _input: ListBanksInput,
  ): Promise<TimestateResponse<ListBanksData>> {
    const user = ctx.user;
    if (user === null) {
      throw new Error("listBanksService requires authenticated context.user");
    }

    const rows = callerIsAdmin(user.roles)
      ? await bankRepository.listAll(ctx.database)
      : await bankRepository.listByOwner(ctx.database, user.id);

    return success({ items: rows.map(toBankRecord) });
  },
};
