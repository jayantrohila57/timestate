/** First duplicate id in the list, if any. */
export function findDuplicateId(ids: readonly string[]): string | undefined {
  const seen = new Set<string>();
  for (const id of ids) {
    if (seen.has(id)) {
      return id;
    }
    seen.add(id);
  }
  return undefined;
}

export function parseActionId(id: string): { operation: string; resource: string } {
  const dot = id.indexOf(".");
  if (dot <= 0 || dot === id.length - 1) {
    throw new Error(`Invalid action id: ${id}`);
  }
  return {
    operation: id.slice(0, dot),
    resource: id.slice(dot + 1),
  };
}
