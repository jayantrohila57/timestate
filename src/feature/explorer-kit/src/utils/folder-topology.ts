export const ancestryDepthLimit = 64;
export const rootFolderKey = "";
export type ExplorerFolder = { id: string; parentId: string | null; name: string };
export type ExplorerBranch<T extends ExplorerFolder> = {
  items: T[];
  status: "loading" | "error" | "ready";
  hasMore: boolean;
};

export type ExplorerFolderPage<T extends ExplorerFolder> = {
  items: T[];
  total: number;
  limit: number;
  offset: number;
};
type ExplorerFolderPageResult<T extends ExplorerFolder> = {
  data?: ExplorerFolderPage<T> | undefined;
  isError: boolean;
  isPending: boolean;
};

export function buildFolderBranch<T extends ExplorerFolder>(
  parentId: string,
  results: readonly ExplorerFolderPageResult<T>[],
  ancestry: readonly T[],
  rootComparator?: (a: T, b: T) => number,
): ExplorerBranch<T> {
  const items = new Map<string, T>();
  const expectedParent = parentId || null;
  for (const page of results) {
    for (const item of page.data?.items ?? []) {
      if (item.parentId === expectedParent) items.set(item.id, item);
    }
  }
  // A verified deep-link path may include siblings beyond the first page.
  for (const node of ancestry) {
    if (node.parentId === expectedParent && !items.has(node.id)) items.set(node.id, node);
  }
  let status: ExplorerBranch<T>["status"] = "ready";
  if (results.some((query) => query.isError)) status = "error";
  else if (results.some((query) => query.isPending)) status = "loading";
  const last = results.at(-1)?.data;
  return {
    items:
      parentId === rootFolderKey && rootComparator
        ? [...items.values()].sort(rootComparator)
        : [...items.values()],
    status,
    hasMore:
      status === "ready" && last !== undefined && last.offset + last.items.length < last.total,
  };
}

/** Walk only cached, actor-scoped records. The caller requests the first missing ancestor. */
export function folderAncestry<T extends ExplorerFolder>(
  selectedId: string | undefined,
  read: (id: string) => T | undefined,
) {
  const ids: string[] = [];
  const nodes: T[] = [];
  const seen = new Set<string>();
  let next = selectedId;
  while (next && ids.length < ancestryDepthLimit && !seen.has(next)) {
    seen.add(next);
    ids.push(next);
    const node = read(next);
    if (!node || node.id !== next)
      return { ids, ancestors: nodes.reverse(), complete: false, invalid: Boolean(node) };
    nodes.push(node);
    next = node.parentId ?? undefined;
  }
  return {
    ids,
    ancestors: nodes.reverse(),
    complete: next === undefined,
    invalid: next !== undefined,
  };
}
