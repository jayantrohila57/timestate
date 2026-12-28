import { rootFolderKey } from "./folder-topology.js";

type FolderHistoryEntry = { index: number; key: string; url?: string | null };
export type FolderNavigation = EventTarget & {
  currentEntry?: FolderHistoryEntry | null;
  entries: () => FolderHistoryEntry[];
  traverseTo: (key: string) => { finished: Promise<unknown> };
};

export function browserFolderNavigation(): FolderNavigation | undefined {
  return typeof window === "undefined"
    ? undefined
    : (window as Window & { navigation?: FolderNavigation }).navigation;
}

export type ExplorerHistoryOptions = {
  idParam: string;
  validateId: (value: string) => string | undefined;
  allowPresentation?: (key: string, value: string) => boolean;
};

export function folderContextFromHref(
  href: string | null | undefined,
  canonicalHref: string,
  options: ExplorerHistoryOptions,
) {
  if (!href) return undefined;
  try {
    const url = new URL(href);
    const canonical = new URL(canonicalHref);
    if (
      url.origin !== canonical.origin ||
      url.username ||
      url.password ||
      url.hash ||
      url.pathname.replace(/\/$/, "") !== canonical.pathname.replace(/\/$/, "")
    )
      return undefined;
    const params = [...url.searchParams.entries()].filter(
      ([key, value]) => !options.allowPresentation?.(key, value),
    );
    if (params.length === 0) return rootFolderKey;
    if (params.length !== 1 || params[0]?.[0] !== options.idParam) return undefined;
    return options.validateId(params[0][1]);
  } catch {
    return undefined;
  }
}

/** Do not cross a non-explorer entry, a different origin, or non-folder URL state. */
export function adjacentFolderHistory(
  navigation: FolderNavigation | undefined,
  canonicalHref: string,
  direction: -1 | 1,
  options: ExplorerHistoryOptions,
) {
  const current = navigation?.currentEntry;
  if (!(current && navigation)) return undefined;
  const currentFolder = folderContextFromHref(current.url, canonicalHref, options);
  if (currentFolder === undefined) return undefined;
  const adjacent = navigation.entries().find((entry) => entry.index === current.index + direction);
  const adjacentFolder = folderContextFromHref(adjacent?.url, canonicalHref, options);
  if (adjacentFolder === undefined || adjacentFolder === currentFolder) return undefined;
  return adjacent;
}
