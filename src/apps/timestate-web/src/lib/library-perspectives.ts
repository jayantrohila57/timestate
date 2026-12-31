import type {
  ExplorerActions,
  ExplorerSortCriterion,
  ExplorerSortDirection,
} from "@timestate/feature-explorer-kit";
import type { folderList } from "@timestate/module-folder/client";
import type { FolderBranch } from "@/lib/library-folders";

import { useQueries } from "@tanstack/react-query";

import { type Category, useCategoryList } from "@timestate/module-category/client";
import { fileList } from "@timestate/module-file/client";

import { folderPageSize } from "@/lib/library-folders";
import { sortLibraryItems, toLibraryFile } from "@/lib/library-items";

type Common = {
  enabled: boolean;
  scope: Parameters<typeof folderList.query>[0];
  q: string;
  contentPageCounts: Readonly<Record<string, number>>;
  actions: ExplorerActions;
  sortCriterion: ExplorerSortCriterion;
  sortDirection: ExplorerSortDirection;
  locale: string;
};

/** Route-layer data composition, not a UI feature or business record. */
export type LibraryCategoryFilter = Category | "uncategorized";
export function useLibraryCategoryListing({
  enabled,
  scope,
  q,
  contentPageCounts,
  actions,
  sortCriterion,
  sortDirection,
  locale,
  category,
}: Common & { category?: LibraryCategoryFilter | undefined }) {
  // Taxonomy is independent of physical folders. List actual files by their persisted category.
  const summary = useCategoryList(
    scope,
    { query: {}, params: {}, body: {} },
    { enabled, staleTime: 30_000 },
  );
  const key = JSON.stringify(["taxonomy-category", category, q]);
  const pages = enabled
    ? Array.from({ length: contentPageCounts[key] ?? 1 }, (_, index) => index * folderPageSize)
    : [];
  const queries = useQueries({
    queries: pages.map((offset) =>
      fileList.query(
        scope,
        {
          query: {
            limit: folderPageSize,
            offset,
            tagMode: "all",
            ...(category ? { category } : {}),
            ...(q ? { name: q } : {}),
          },
          params: {},
          body: {},
        },
        { staleTime: 30_000 },
      ),
    ),
  });
  const rows = new Map<string, ReturnType<typeof toLibraryFile>>();
  for (const query of queries)
    for (const row of query.data?.items ?? []) {
      if (
        !category ||
        (category === "uncategorized" ? row.category === null : row.category === category)
      )
        rows.set(row.id, toLibraryFile(row));
    }
  let status: FolderBranch["status"] = "ready";
  if (queries.some((x) => x.isError)) status = "error";
  else if (queries[0]?.isPending) status = "loading";
  const last = queries.filter((x) => x.data).at(-1)?.data;
  const loadingMore = status === "ready" && queries.some((x) => x.isPending);
  return {
    summary,
    items: sortLibraryItems([...rows.values()], sortCriterion, sortDirection, locale),
    status,
    loadingMore,
    hasMore: status === "ready" && Boolean(last && last.offset + last.items.length < last.total),
    onLoadMore: () => {
      if (!loadingMore) actions.loadMoreContent(key, folderPageSize);
    },
    onRetry: () => {
      for (const query of queries) if (query.isError) void query.refetch();
    },
  };
}

export function useLibraryTagListing({
  enabled,
  scope,
  q,
  contentPageCounts,
  actions,
  sortCriterion,
  sortDirection,
  locale,
  tagId,
  activeTagId,
  tagStatus,
  onRetryTags,
}: Common & {
  tagId?: string | undefined;
  activeTagId?: string | undefined;
  tagStatus: FolderBranch["status"];
  onRetryTags: () => void;
}) {
  const tagKey = JSON.stringify(["tag", tagId, q]);
  const tagPages =
    enabled && activeTagId
      ? Array.from({ length: contentPageCounts[tagKey] ?? 1 }, (_, index) => index * folderPageSize)
      : [];
  const tagQueries = useQueries({
    queries: tagPages.map((offset) =>
      fileList.query(
        scope,
        {
          query: {
            limit: folderPageSize,
            offset,
            tagMode: "all",
            tagIds: [activeTagId ?? ""],
            ...(q ? { name: q } : {}),
          },
          params: {},
          body: {},
        },
        { staleTime: 30_000 },
      ),
    ),
  });
  const tagRows = new Map<string, ReturnType<typeof toLibraryFile>>();
  for (const result of tagQueries)
    for (const row of result.data?.items ?? [])
      if (row.tags.some((tag) => tag.id === activeTagId)) tagRows.set(row.id, toLibraryFile(row));
  let tagListingStatus: FolderBranch["status"] = "ready";
  if (
    tagStatus === "error" ||
    tagQueries.some((result) => result.isError) ||
    (tagStatus === "ready" && !activeTagId)
  )
    tagListingStatus = "error";
  else if (tagStatus === "loading" || tagQueries[0]?.isPending) tagListingStatus = "loading";
  const tagLoadingMore =
    tagListingStatus === "ready" && tagQueries.some((result) => result.isPending);
  const lastTagPage = tagQueries.filter((result) => result.data).at(-1)?.data;
  const tagListing = {
    items: sortLibraryItems([...tagRows.values()], sortCriterion, sortDirection, locale),
    status: tagListingStatus,
    loadingMore: tagLoadingMore,
    hasMore:
      tagListingStatus === "ready" &&
      Boolean(lastTagPage && lastTagPage.offset + lastTagPage.items.length < lastTagPage.total),
    onLoadMore: () => {
      if (!tagLoadingMore) actions.loadMoreContent(tagKey, folderPageSize);
    },
    onRetry: () => {
      onRetryTags();
      for (const result of tagQueries) if (result.isError) void result.refetch();
    },
  };
  return tagListing;
}
