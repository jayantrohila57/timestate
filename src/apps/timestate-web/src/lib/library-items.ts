import type {
  ExplorerFolderTone,
  ExplorerItem,
  ExplorerSortCriterion,
  ExplorerSortDirection,
} from "@timestate/feature-explorer-kit";
import type { fileList } from "@timestate/module-file/client";
import type { folderList } from "@timestate/module-folder/client";

const systemFolderTones: Record<NonNullable<ListedFolder["systemKey"]>, ExplorerFolderTone> = {
  banking: "blue",
  credit_borrowing: "violet",
  retirement: "amber",
  investments: "emerald",
  insurance: "sky",
  payments: "teal",
  uncategorized: "neutral",
};

type ListedFolder = Awaited<ReturnType<typeof folderList.call>>["items"][number];
type ListedFile = Awaited<ReturnType<typeof fileList.call>>["items"][number];
export type LibraryItem = ExplorerItem & { fileKind?: string | null; tagNames?: readonly string[] };

export function toLibraryFolder(row: ListedFolder): LibraryItem {
  return {
    id: row.id,
    name: row.name,
    kind: "folder",
    childItemCount: row.childItemCount,
    ...(row.systemKey
      ? {
          folderTone: systemFolderTones[row.systemKey],
        }
      : {}),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export function toLibraryFile(row: ListedFile): LibraryItem {
  return {
    id: row.id,
    name: row.fileName,
    kind: "file",
    fileKind: row.kind,
    mimeType: row.mimeType,
    sizeBytes: String(row.sizeBytes),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    tagNames: row.tags.map((tag) => tag.name),
  };
}

function sortableValue(
  item: LibraryItem,
  criterion: ExplorerSortCriterion,
  collator: Intl.Collator,
) {
  switch (criterion) {
    case "name":
      return item.name;
    case "kind":
      return item.kind === "folder" ? "folder" : (item.fileKind ?? item.mimeType ?? "file");
    case "size":
      return item.sizeBytes === undefined || item.sizeBytes === null
        ? undefined
        : BigInt(item.sizeBytes);
    case "dateAdded":
      return item.createdAt ?? undefined;
    case "dateModified":
      return item.updatedAt ?? undefined;
    case "tags":
      return item.tagNames === undefined
        ? undefined
        : [...item.tagNames].sort(collator.compare).join("\u0000");
    case "lastOpened":
      return undefined;
  }
}

/** Sort only loaded actual values; unknown fields always follow known values. */
export function sortLibraryItems(
  items: readonly LibraryItem[],
  criterion: ExplorerSortCriterion,
  direction: ExplorerSortDirection,
  locale: string,
): LibraryItem[] {
  const collator = new Intl.Collator(locale, { numeric: true, sensitivity: "base" });
  const order = direction === "ascending" ? 1 : -1;
  return [...items].sort((a, b) => {
    const left = sortableValue(a, criterion, collator);
    const right = sortableValue(b, criterion, collator);
    if (left === undefined && right !== undefined) return 1;
    if (right === undefined && left !== undefined) return -1;
    let comparison = 0;
    if (typeof left === "bigint" && typeof right === "bigint") {
      if (left < right) comparison = -1;
      else if (left > right) comparison = 1;
    } else if (typeof left === "string" && typeof right === "string")
      comparison = collator.compare(left, right);
    return comparison * order || collator.compare(a.name, b.name) || a.id.localeCompare(b.id);
  });
}
