import type {
  ExplorerBranch,
  ExplorerFolderPage,
  FolderNavigation,
} from "@timestate/feature-explorer-kit";

import { z } from "zod";

import {
  buildFolderBranch as buildExplorerBranch,
  folderContextFromHref as explorerContextFromHref,
} from "@timestate/feature-explorer-kit";

export {
  ancestryDepthLimit,
  browserFolderNavigation,
  folderAncestry,
  rootFolderKey,
} from "@timestate/feature-explorer-kit";

export const folderPageSize = 100;

export type FolderNode = {
  id: string;
  parentId: string | null;
  name: string;
  systemKey?: string | null;
};

const systemRootOrder = [
  "banking",
  "credit_borrowing",
  "retirement",
  "investments",
  "insurance",
  "payments",
  "uncategorized",
];

function rootOrder(node: FolderNode) {
  const index = systemRootOrder.indexOf(node.systemKey ?? "");
  return index === -1 ? systemRootOrder.length : index;
}
export type FolderBranch = ExplorerBranch<FolderNode>;

export function folderPageInput(parentId: string, offset: number) {
  return {
    query: {
      limit: folderPageSize,
      offset,
      ...(parentId ? { folderId: parentId } : { root: "true" as const }),
    },
    params: {},
    body: {},
  };
}

export function folderGetInput(id: string) {
  return { query: {}, params: { id }, body: {} };
}

export type FolderPage = ExplorerFolderPage<FolderNode>;

export function buildFolderBranch(
  parentId: string,
  results: readonly { data?: FolderPage | undefined; isError: boolean; isPending: boolean }[],
  ancestry: readonly FolderNode[],
): FolderBranch {
  return buildExplorerBranch(parentId, results, ancestry, (a, b) => rootOrder(a) - rootOrder(b));
}

const folderIdSchema = z.uuid();
const historyOptions = {
  idParam: "folderId",
  validateId: (value: string) => {
    const parsed = folderIdSchema.safeParse(value);
    return parsed.success ? parsed.data : undefined;
  },
};
function validDisclosureList(value: string, schema: z.ZodType) {
  try {
    return value.length <= 2200 && schema.safeParse(JSON.parse(value)).success;
  } catch {
    return false;
  }
}
const folderDisclosures = z.array(z.uuid()).max(50);
const sectionDisclosures = z.array(z.enum(["views", "folders", "tags"])).max(3);
const presentationOptions = {
  ...historyOptions,
  allowPresentation: (key: string, value: string) =>
    (key === "view" && ["icons", "list", "columns", "gallery"].includes(value)) ||
    (key === "q" && value.length <= 200) ||
    ((key === "treeOpen" || key === "asideCollapsed") && (value === "true" || value === "false")) ||
    ((key === "expandedFolders" || key === "collapsedFolders") &&
      validDisclosureList(value, folderDisclosures)) ||
    (key === "collapsedSections" && validDisclosureList(value, sectionDisclosures)),
};

export const folderContextFromHref = (
  href: string | null | undefined,
  canonicalHref: string,
  allowPresentation = false,
) =>
  explorerContextFromHref(
    href,
    canonicalHref,
    allowPresentation ? presentationOptions : historyOptions,
  );
/** Only validated same-origin Library destinations, including virtual perspectives, participate. */
export function libraryContextFromHref(href: string | null | undefined, canonicalHref: string) {
  if (!href) return undefined;
  try {
    const url = new URL(href),
      canonical = new URL(canonicalHref);
    if (
      url.origin !== canonical.origin ||
      url.username ||
      url.password ||
      url.hash ||
      url.pathname.replace(/\/$/, "") !== canonical.pathname.replace(/\/$/, "")
    )
      return undefined;
    const values = url.searchParams.getAll("perspective");
    if (values.length === 0) return folderContextFromHref(url.href, canonicalHref, true);
    if (values.length !== 1) return undefined;
    const perspective = values[0];
    if (perspective === "domains") {
      url.searchParams.delete("perspective");
      return folderContextFromHref(url.href, canonicalHref, true);
    }
    const tagIds = url.searchParams.getAll("tagId");
    for (const [key, value] of url.searchParams) {
      if (key === "perspective" || key === "tagId") continue;
      if (
        !presentationOptions.allowPresentation(key, value) ||
        url.searchParams.getAll(key).length !== 1
      )
        return undefined;
    }
    if (perspective === "tag")
      return tagIds.length === 1 && folderIdSchema.safeParse(tagIds[0]).success
        ? `tag:${tagIds[0]}`
        : undefined;
    return tagIds.length === 0 && ["categories", "products", "bin"].includes(perspective ?? "")
      ? `perspective:${perspective}`
      : undefined;
  } catch {
    return undefined;
  }
}

export function adjacentFolderHistory(
  navigation: FolderNavigation | undefined,
  canonicalHref: string,
  direction: -1 | 1,
) {
  const current = navigation?.currentEntry;
  if (!(current && navigation)) return undefined;
  const context = libraryContextFromHref(current.url, canonicalHref);
  if (context === undefined) return undefined;
  const adjacent = navigation.entries().find((entry) => entry.index === current.index + direction);
  const next = libraryContextFromHref(adjacent?.url, canonicalHref);
  return next === undefined || next === context ? undefined : adjacent;
}
