import type { PrivateFileRecord, PrivateFileStore } from "../types/private-files.types.js";

export function createMemoryPrivateFileStore(): PrivateFileStore {
  const byId = new Map<string, PrivateFileRecord>();

  return {
    save(record: PrivateFileRecord): void {
      byId.set(record.id, record);
    },
    findById(fileId: string): PrivateFileRecord | undefined {
      return byId.get(fileId);
    },
  };
}
