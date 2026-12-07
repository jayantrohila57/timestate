import { randomUUID } from "node:crypto";
import type { ActionRegistry } from "@timestate/feature-actions";
import { auditRecordInputSchema } from "../schema/audit.schema.js";
import type { AuditRecord, AuditRecorder, AuditStore } from "../types/audit.types.js";

type AuditRecorderOptions = {
  readonly store: AuditStore;
  readonly registry?: ActionRegistry<string>;
};

export function createAuditRecorder(options: AuditRecorderOptions): AuditRecorder {
  const { store, registry } = options;

  return {
    async record(input) {
      const parsed = auditRecordInputSchema.parse(input);
      if (registry !== undefined) {
        const action = registry.require(parsed.actionId);
        if (!action.audit) {
          return false;
        }
      }
      const entry: AuditRecord = {
        ...parsed,
        id: randomUUID(),
        occurredAt: parsed.occurredAt ?? new Date(),
      };
      await store.append(entry);
      return true;
    },
  };
}
