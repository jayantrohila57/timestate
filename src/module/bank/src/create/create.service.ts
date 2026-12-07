import { randomUUID } from "node:crypto";
import { success, type TimestateResponse } from "@timestate/packages-errors";
import type { TimestateRpcContext } from "@timestate/packages-rpc";
import { bankRepository } from "../bank.repository.js";
import { toBankRecord } from "../bank.utils.js";
import type { BankRecord, CreateBankInput } from "./create.schema.js";

const CREATE_BANK_ACTION = "create.bank" as const;
const BANK_CREATED_EVENT = "bank.created" as const;

async function recordCreateBankAudit(ctx: TimestateRpcContext, bankId: string, ownerId: string) {
  const executionId = ctx.requestId.length > 0 ? ctx.requestId : randomUUID();
  try {
    const audited = await ctx.auditRecorder.record({
      actionId: CREATE_BANK_ACTION,
      actorId: ownerId,
      executionId,
      targetType: "bank",
      targetId: bankId,
    });
    if (!audited) {
      ctx.logger.warn({ bankId, actionId: CREATE_BANK_ACTION }, "audit skipped after bank create");
    }
  } catch (error) {
    ctx.logger.warn(
      { err: error, bankId, actionId: CREATE_BANK_ACTION },
      "audit record failed after bank create commit",
    );
  }
}

function publishBankCreatedEvent(ctx: TimestateRpcContext, bankId: string, ownerId: string) {
  const executionId = ctx.requestId.length > 0 ? ctx.requestId : randomUUID();
  try {
    ctx.eventBus.publish(
      BANK_CREATED_EVENT,
      { bankId },
      {
        actionId: CREATE_BANK_ACTION,
        actorId: ownerId,
        executionId,
      },
    );
  } catch (error) {
    ctx.logger.warn(
      { err: error, bankId, eventId: BANK_CREATED_EVENT },
      "event publish failed after bank create commit",
    );
  }
}

export const createBankService = {
  async create(
    ctx: TimestateRpcContext,
    input: CreateBankInput,
  ): Promise<TimestateResponse<BankRecord>> {
    const ownerId = ctx.user?.id;
    if (ownerId === undefined) {
      throw new Error("createBankService requires authenticated context.user");
    }

    const row = await bankRepository.insert(ctx.database, {
      id: randomUUID(),
      name: input.name,
      ownerId,
    });
    const record = toBankRecord(row);

    await recordCreateBankAudit(ctx, row.id, ownerId);
    publishBankCreatedEvent(ctx, row.id, ownerId);

    return success(record);
  },
};
