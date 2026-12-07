import type { z } from "zod";
import type { auditRecordInputSchema } from "../schema/audit.schema.js";

export type AuditRecordInput = z.input<typeof auditRecordInputSchema>;

export type AuditRecord = z.output<typeof auditRecordInputSchema> & {
  readonly id: string;
  readonly occurredAt: Date;
};

export type AuditStore = {
  append(record: AuditRecord): Promise<void>;
  list(options?: { limit?: number }): Promise<readonly AuditRecord[]>;
};

export type AuditRecorder = {
  record(input: AuditRecordInput): Promise<boolean>;
};
