import type { AuditRecord, AuditStore } from "../types/audit.types.js";

export function createMemoryAuditStore(): AuditStore & { readonly records: AuditRecord[] } {
  const records: AuditRecord[] = [];

  return {
    records,
    async append(record) {
      records.push(record);
    },
    async list(options) {
      const limit = options?.limit;
      if (limit === undefined) {
        return [...records];
      }
      return records.slice(-limit);
    },
  };
}
