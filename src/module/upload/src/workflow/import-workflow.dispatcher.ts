import { randomUUID } from "node:crypto";

import { z } from "zod";

import { QueueClient } from "@timestate/packages-queue";

export const VERCEL_IMPORT_TOPIC = "timestate-import-workflow-v1";
export const importQueuePayload = z.strictObject({
  itemId: z.uuid(),
  generation: z.number().int().nonnegative().max(2147483647),
});
export type ImportQueueMessage = z.infer<typeof importQueuePayload>;
export type ImportDispatcher = (items: readonly ImportQueueMessage[]) => Promise<void>;
export function importGeneration(item: { attempts: number; consecutiveAttempts: number }) {
  return item.attempts - item.consecutiveAttempts;
}
export function importQueueMessage(item: {
  id: string;
  attempts: number;
  consecutiveAttempts: number;
}): ImportQueueMessage {
  return { itemId: item.id, generation: importGeneration(item) };
}

/** Publish before the authoritative DB transaction commits. Partial sends cannot run uncommitted work. */
export function createVercelImportWorkflowDispatcher(
  client: Pick<QueueClient, "sendBatch"> = new QueueClient({ region: "sin1" }),
): ImportDispatcher {
  return async (items) => {
    if (!items.length) return;
    // One key per publish transaction; a rolled-back transaction must not suppress the next user retry.
    const dispatch = randomUUID();
    for (let offset = 0; offset < items.length; offset += 100) {
      const batch = items.slice(offset, offset + 100).map((item, index) => ({
        payload: importQueuePayload.parse(item),
        idempotencyKey: `${dispatch}:${item.itemId}:${item.generation}`,
        retentionSeconds: 86400,
        delaySeconds: Math.min(100, 5 + (offset + index) * 5),
      }));
      const result = await client.sendBatch(VERCEL_IMPORT_TOPIC, batch).catch(() => {
        throw new Error("Import queue publish failed");
      });
      if (result.length !== batch.length || result.some((item) => item.status === "failed"))
        throw new Error("Import queue publish failed");
    }
  };
}
