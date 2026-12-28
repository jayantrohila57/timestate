import type { EventBus } from "@timestate/feature/events";

import { randomUUID } from "node:crypto";

import { appMeta, type Database } from "@timestate/packages/db";

export type FixtureMutationInput = {
  recordKey: string;
  /** When true, the transaction rolls back and no event is published. */
  failBeforeCommit?: boolean;
};

export type FixtureMutationResult =
  | { ok: true; recordKey: string }
  | { ok: false; reason: "mutation_failed" };

/**
 * Persist a harness row, then publish `fixture.mutated` only after the transaction commits.
 */
export async function runFixtureMutation(
  database: Database,
  eventBus: EventBus<"fixture.mutated">,
  input: FixtureMutationInput,
): Promise<FixtureMutationResult> {
  try {
    await database.db.transaction(async (tx) => {
      if (input.failBeforeCommit === true) {
        throw new Error("fixture mutation aborted");
      }
      await tx.insert(appMeta).values({ key: input.recordKey });
    });
  } catch {
    return { ok: false, reason: "mutation_failed" };
  }

  eventBus.publish(
    "fixture.mutated",
    { recordKey: input.recordKey },
    {
      actionId: "mutate.fixture",
      actorId: "wiring-fixture-actor",
      executionId: randomUUID(),
    },
  );

  return { ok: true, recordKey: input.recordKey };
}
