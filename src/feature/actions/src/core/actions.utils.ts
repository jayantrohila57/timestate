import { findDuplicateId, splitFirstDot } from "@timestate/packages-utils";

export { findDuplicateId };

export function parseActionId(id: string): { operation: string; resource: string } {
  const parts = splitFirstDot(id);
  if (!parts) {
    throw new Error(`Invalid action id: ${id}`);
  }
  const [operation, resource] = parts;
  return { operation, resource };
}
