import type {
  ExplorerActions,
  ExplorerSortCriterion,
  ExplorerSortDirection,
} from "@timestate/feature-explorer-kit";
import type { FolderBranch } from "@/lib/library-folders";

import { useQueries } from "@tanstack/react-query";

import { fileList } from "@timestate/module-file/client";
import { folderList } from "@timestate/module-folder/client";

import { folderPageInput, folderPageSize, rootFolderKey } from "@/lib/library-folders";
import { sortLibraryItems, toLibraryFile, toLibraryFolder } from "@/lib/library-items";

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
export function useLibraryCategoryListing({
  enabled,
  scope,
  q,
  contentPageCounts,
  actions,
  sortCriterion,
  sortDirection,
  locale,
  rootBranch,
  onRetryRoot,
}: Common & { rootBranch?: FolderBranch | undefined; onRetryRoot: () => void }) {
  // Virtual views use real owner-scoped records without modifying the physical tree.
  const domainRoots = (rootBranch?.items ?? []).filter(
    (node) => node.systemKey && node.systemKey !== "uncategorized",
  );
  const categoryKey = (parentId: string) => JSON.stringify(["categories", parentId, q]);
  const categoryPages = enabled
    ? domainRoots.flatMap((root) =>
        Array.from({ length: contentPageCounts[categoryKey(root.id)] ?? 1 }, (_, index) => ({
          parentId: root.id,
          offset: index * folderPageSize,
        })),
      )
    : [];
  const categoryQueries = useQueries({
    queries: categoryPages.map(({ parentId, offset }) => {
      const input = folderPageInput(parentId, offset);
      return folderList.query(
        scope,
        { ...input, query: { ...input.query, ...(q ? { name: q } : {}) } },
        { staleTime: 30_000 },
      );
    }),
  });
  const categoryRows = new Map<string, ReturnType<typeof toLibraryFolder>>();
  for (const [index, result] of categoryQueries.entries())
    for (const row of result.data?.items ?? [])
      if (row.parentId === categoryPages[index]?.parentId)
        categoryRows.set(row.id, toLibraryFolder(row));
  const categoryMore = domainRoots.filter((root) => {
    const last = categoryQueries
      .filter((result, index) => categoryPages[index]?.parentId === root.id && result.data)
      .at(-1)?.data;
    return Boolean(last && last.offset + last.items.length < last.total);
  });
  let categoryStatus: FolderBranch["status"] = "ready";
  if (rootBranch?.status === "error" || categoryQueries.some((result) => result.isError))
    categoryStatus = "error";
  else if (
    rootBranch?.status !== "ready" ||
    categoryQueries.some((result, index) => categoryPages[index]?.offset === 0 && result.isPending)
  )
    categoryStatus = "loading";
  const categoriesLoadingMore =
    categoryStatus === "ready" && categoryQueries.some((result) => result.isPending);
  const categoryListing = {
    items: sortLibraryItems([...categoryRows.values()], sortCriterion, sortDirection, locale),
    status: categoryStatus,
    loadingMore: categoriesLoadingMore,
    hasMore:
      categoryStatus === "ready" && (categoryMore.length > 0 || Boolean(rootBranch?.hasMore)),
    onLoadMore: () => {
      if (categoriesLoadingMore) return;
      for (const root of categoryMore)
        actions.loadMoreContent(categoryKey(root.id), folderPageSize);
      if (rootBranch?.hasMore) actions.loadMore(rootFolderKey, folderPageSize);
    },
    onRetry: () => {
      onRetryRoot();
      for (const result of categoryQueries) if (result.isError) void result.refetch();
    },
  };
  return categoryListing;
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
