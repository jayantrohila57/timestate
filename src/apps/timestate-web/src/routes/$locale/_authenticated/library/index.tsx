import type { SupportedLocale } from "@timestate/feature-intl";

import { useQueries, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useLocation, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "use-intl";
import { z } from "zod";

import {
  ExplorerColumnsView,
  type ExplorerDisclosurePreferences,
  ExplorerIconsView,
  type ExplorerItem,
  ExplorerLayout,
  ExplorerListView,
  type ExplorerPerspective,
  ExplorerPerspectives,
  ExplorerProvider,
  ExplorerTagPerspectives,
  type ExplorerViewLabels,
  useExplorerStore,
} from "@timestate/feature-explorer-kit";
import { menuSelectPlugin } from "@timestate/feature-field-kit";
import { domainKey, useMutationFeedback } from "@timestate/feature-query-kit";
import { categories, categoriesList } from "@timestate/module-category/client";
import { fileGet, fileList, useFileUpdate } from "@timestate/module-file/client";
import { LibraryFileDetailsDialog } from "@timestate/module-file/file-details-dialog";
import { LibraryNewFolderDialog } from "@timestate/module-file/new-folder-dialog";
import { folderGet, folderList, useFolderCreate } from "@timestate/module-folder/client";
import { tagsList, useTagList } from "@timestate/module-tag/client";
import { routeHref, urlRegistry } from "@timestate/packages-config/url-registry";
import { Button } from "@timestate/packages-ui/components/button";

import { env } from "@/env";
import { authScope } from "@/lib/auth-query";
import {
  adjacentFolderHistory,
  browserFolderNavigation,
  buildFolderBranch,
  type FolderBranch,
  folderAncestry,
  folderContextFromHref,
  folderGetInput,
  folderPageInput,
  folderPageSize,
  rootFolderKey,
} from "@/lib/library-folders";
import { sortLibraryItems, toLibraryFile, toLibraryFolder } from "@/lib/library-items";
import { useLibraryCategoryListing, useLibraryTagListing } from "@/lib/library-perspectives";
import { LibraryFileTaxonomy, LibraryTagManager } from "@/lib/library-taxonomy";

const searchSchema = z
  .object({
    view: z.enum(["icons", "list", "columns"]).optional().catch(undefined),
    q: z.string().trim().max(200).optional(),
    perspective: z
      .enum(["domains", "categories", "products", "bin", "tag"])
      .optional()
      .catch(undefined),
    tagId: z.uuid().optional().catch(undefined),
    categoryKey: z
      .enum([...categories, "uncategorized"])
      .optional()
      .catch(undefined),
    folderId: z.uuid().optional(),
    treeOpen: z.boolean().optional().catch(undefined),
    asideCollapsed: z.boolean().optional().catch(undefined),
    expandedFolders: z
      .array(z.uuid())
      .max(50)
      .transform((ids) => [...new Set(ids)])
      .optional()
      .catch(undefined),
    collapsedFolders: z
      .array(z.uuid())
      .max(50)
      .transform((ids) => [...new Set(ids)])
      .optional()
      .catch(undefined),
    collapsedSections: z
      .array(z.enum(["views", "folders", "tags"]))
      .max(3)
      .transform((ids) => [...new Set(ids)])
      .optional()
      .catch(undefined),
    fileId: z.uuid().optional().catch(undefined),
    fileAction: z.enum(["edit", "metadata", "category", "tags"]).optional(),
    fileOffset: z.coerce.number().int().min(0).max(1000000).optional(),
    folderOffset: z.coerce.number().int().min(0).max(1000000).optional(),
    upload: z.union([z.literal(1), z.literal("1")]).optional(),
  })
  .passthrough();

export const Route = createFileRoute("/$locale/_authenticated/library/")({
  validateSearch: searchSchema,
  component: LibraryExplorerPage,
});

function LibraryExplorerPage() {
  const { session } = Route.useRouteContext();
  const {
    folderId,
    perspective = "domains",
    treeOpen,
    asideCollapsed,
    expandedFolders,
    collapsedFolders,
    collapsedSections,
  } = Route.useSearch();
  const navigate = useNavigate();
  const { locale } = Route.useParams();
  const selected = perspective === "domains" ? folderId : undefined;
  const disclosures = useMemo<ExplorerDisclosurePreferences>(
    () => ({
      rootExpanded: treeOpen ?? Boolean(selected),
      asideCollapsed: asideCollapsed ?? false,
      opened: expandedFolders ?? [],
      closedAt: selected,
      closedAncestors: collapsedFolders ?? [],
      sidebarGroups: {
        views: !collapsedSections?.includes("views"),
        folders: !collapsedSections?.includes("folders"),
        tags: !collapsedSections?.includes("tags"),
      },
    }),
    [selected, treeOpen, expandedFolders, collapsedFolders, collapsedSections, asideCollapsed],
  );
  function updateDisclosures(next: ExplorerDisclosurePreferences) {
    const sections = (
      Object.keys(next.sidebarGroups) as (keyof typeof next.sidebarGroups)[]
    ).filter((key) => !next.sidebarGroups[key]);
    void navigate({
      to: urlRegistry.web.library.path,
      params: { locale },
      replace: true,
      search: (prev) => ({
        ...prev,
        treeOpen: next.rootExpanded === Boolean(selected) ? undefined : next.rootExpanded,
        asideCollapsed: next.asideCollapsed || undefined,
        expandedFolders: next.opened.length ? next.opened.slice(0, 50) : undefined,
        collapsedFolders: next.closedAncestors.length
          ? next.closedAncestors.slice(0, 50)
          : undefined,
        collapsedSections: sections.length ? sections : undefined,
      }),
    });
  }
  return (
    <ExplorerProvider
      actorKey={session.id}
      folderId={selected}
      disclosures={disclosures}
      onDisclosuresChange={updateDisclosures}
    >
      <OwnerLibraryExplorer />
    </ExplorerProvider>
  );
}

function OwnerLibraryExplorer() {
  const {
    folderId: requestedFolderId,
    fileId,
    view = "icons",
    perspective = "domains",
    tagId: requestedTagId,
    categoryKey: requestedCategory,
    expandedFolders,
    collapsedSections,
    treeOpen,
    asideCollapsed,
  } = Route.useSearch();
  const q = ""; // Legacy q no longer filters the canvas.
  const folderId = perspective === "domains" ? requestedFolderId : undefined;
  const tagId = perspective === "tag" ? requestedTagId : undefined;
  const categoryKey = perspective === "categories" ? requestedCategory : undefined;
  const { locale } = Route.useParams();
  const { session } = Route.useRouteContext();
  const t = useTranslations("Web.explorer");
  const categoryLabels = useTranslations("AuthSections.storageCategoryLabels");
  const [tagManagerOpen, setTagManagerOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const client = useQueryClient();
  const feedback = useMutationFeedback();
  const scope = authScope(locale as SupportedLocale, session.id);
  const tagsQuery = useTagList(scope, { query: {}, params: {}, body: {} }, { staleTime: 30_000 });
  const ownerTags = tagsQuery.isSuccess ? tagsQuery.data.items : [];
  const activeTag = ownerTags.find((tag) => tag.id === tagId);
  let tagStatus: FolderBranch["status"] = "ready";
  if (tagsQuery.isError) tagStatus = "error";
  else if (tagsQuery.isPending) tagStatus = "loading";
  const requestedFileIds = fileId ? [fileId] : [];
  const [fileDetailsQuery] = useQueries({
    queries: requestedFileIds.map((id) =>
      fileGet.query(scope, { query: {}, params: { id }, body: {} }, { staleTime: 0, gcTime: 0 }),
    ),
  });
  const validatedFile =
    fileDetailsQuery?.isSuccess &&
    !fileDetailsQuery.isFetching &&
    fileDetailsQuery.data.id === fileId &&
    fileDetailsQuery.data.ownerId === session.id
      ? fileDetailsQuery.data
      : undefined;
  let fileDetailsStatus: "loading" | "error" | "ready" = "loading";
  if (
    fileDetailsQuery?.isError ||
    (fileDetailsQuery?.isSuccess && !fileDetailsQuery.isFetching && !validatedFile)
  )
    fileDetailsStatus = "error";
  else if (validatedFile) fileDetailsStatus = "ready";
  const closeFile = () => {
    void navigate({
      to: urlRegistry.web.library.path,
      params: { locale },
      replace: true,
      search: (previous) => ({ ...previous, fileId: undefined, fileAction: undefined }),
    });
  };
  const folderHref = (id?: string) =>
    routeHref(
      urlRegistry.web.library,
      { locale },
      id ? { search: new URLSearchParams({ folderId: id }) } : {},
    );
  const rootHref = folderHref();
  const create = useFolderCreate(scope);
  const canWrite = session.roles.includes("user") || session.roles.includes("admin");
  const restoreName = useFileUpdate({
    ...scope,
    mutationFeedback: {
      pending: t("restoringOriginalName"),
      success: t("originalNameRestored"),
      failure: () => t("originalNameRestoreFailed"),
    },
  });
  const canonicalHref = new URL(rootHref, env.VITE_WEB_ORIGIN).href;

  const opened = useExplorerStore((state) => state.opened);
  const collapsed = useExplorerStore((state) => state.collapsed);
  const pageCounts = useExplorerStore((state) => state.pageCounts);
  const historyRevision = useExplorerStore((state) => state.historyRevision);
  const actions = useExplorerStore((state) => state.actions);
  const selectedItemId = useExplorerStore((state) => state.selectedItemId);
  const contentPageCounts = useExplorerStore((state) => state.contentPageCounts);
  const sortCriterion = useExplorerStore((state) => state.sortCriterion);
  const sortDirection = useExplorerStore((state) => state.sortDirection);
  const searchDraft = useExplorerStore((state) => state.searchDraft) ?? "";
  const [debouncedSearch, setDebouncedSearch] = useState("");
  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(searchDraft.trim()), 200);
    return () => window.clearTimeout(timer);
  }, [searchDraft]);
  const searchEnabled = Boolean(debouncedSearch);
  const [searchFolders, searchFiles] = useQueries({
    queries: [
      folderList.query(
        scope,
        { query: { limit: 20, offset: 0, name: debouncedSearch }, params: {}, body: {} },
        { enabled: searchEnabled, staleTime: 15_000 },
      ),
      fileList.query(
        scope,
        {
          query: { limit: 20, offset: 0, name: debouncedSearch, tagMode: "all" },
          params: {},
          body: {},
        },
        { enabled: searchEnabled, staleTime: 15_000 },
      ),
    ],
  });
  const searchStatus = !searchDraft.trim()
    ? "idle"
    : debouncedSearch !== searchDraft.trim() || searchFolders.isPending || searchFiles.isPending
      ? "loading"
      : searchFolders.isError || searchFiles.isError
        ? "error"
        : "ready";
  const searchItems =
    searchStatus === "ready"
      ? [
          ...(searchFolders.data?.items ?? []).map((item) => ({
            id: item.id,
            kind: "folder" as const,
            name: item.name,
            subtitle: t("itemCount", { count: item.childItemCount ?? 0 }),
          })),
          ...(searchFiles.data?.items ?? []).map((item) => ({
            id: item.id,
            kind: "file" as const,
            name: item.fileName,
            subtitle: item.mimeType ?? t("file"),
          })),
        ]
      : [];

  // Each matching cached record supplies the next ancestor. Only the first missing node
  // is requested per render; existing Get query observers update and safely follow parents.
  const { ids } = folderAncestry(folderId, (id) =>
    client.getQueryData<Awaited<ReturnType<typeof folderGet.call>>>(
      folderGet.key(scope, folderGetInput(id)),
    ),
  );
  const ancestryQueries = useQueries({
    queries: ids.map((id) => folderGet.query(scope, folderGetInput(id), { staleTime: 30_000 })),
  });
  // Read observed query data, not only the cache: every newly resolved ancestor
  // and parent change must trigger rendering and expansion of the next path segment.
  const observed = new Map(ids.map((id, index) => [id, ancestryQueries[index]?.data]));
  const { ancestors, complete, invalid } = folderAncestry(folderId, (id) => observed.get(id));

  let ancestorStatus: FolderBranch["status"] = "loading";
  if (invalid || ancestryQueries.some((result) => result.isError)) ancestorStatus = "error";
  else if (complete) ancestorStatus = "ready";
  const canCreateFolder = Boolean(
    perspective === "domains" &&
      canWrite &&
      folderId &&
      ancestorStatus === "ready" &&
      ancestors[0]?.systemKey,
  );

  const forced = new Set(ancestors.filter((node) => node.id !== folderId).map((node) => node.id));
  const excluded = collapsed.selected === folderId ? collapsed.ids : new Set<string>();
  const expandedIds = new Set([...opened, ...forced].filter((id) => !excluded.has(id)));
  // Deep-linked selections and their parents are visible without loading every descendant.
  const parents = [rootFolderKey, ...expandedIds];
  const pages = parents.flatMap((parentId) =>
    Array.from({ length: pageCounts[parentId] ?? 1 }, (_, index) => ({
      parentId,
      offset: index * folderPageSize,
    })),
  );
  const results = useQueries({
    queries: pages.map(({ parentId, offset }) =>
      folderList.query(scope, folderPageInput(parentId, offset), { staleTime: 30_000 }),
    ),
  });
  const branches: Record<string, FolderBranch> = Object.fromEntries(
    parents.map((parentId) => [
      parentId,
      buildFolderBranch(
        parentId,
        results.filter((_, index) => pages[index]?.parentId === parentId),
        ancestors,
      ),
    ]),
  );

  // Canvas data is independent of manual tree expansion. Columns observe the verified
  // ancestor path; all other views observe only the current folder. Matching tree queries
  // share identical React Query keys. Search applies only to the current canvas column.
  const currentParent = folderId ?? rootFolderKey;
  let contentParents: string[] = [];
  if (perspective === "domains")
    contentParents =
      view === "columns" ? [rootFolderKey, ...ancestors.map((node) => node.id)] : [currentParent];
  const contentQuery = (parentId: string) => (parentId === currentParent ? q : "");
  const contentKey = (parentId: string, kind: "folder" | "file") =>
    JSON.stringify([parentId, contentQuery(parentId), kind]);
  const contentSpecs = (kind: "folder" | "file") =>
    contentParents.flatMap((parentId) =>
      Array.from({ length: contentPageCounts[contentKey(parentId, kind)] ?? 1 }, (_, index) => ({
        parentId,
        offset: index * folderPageSize,
      })),
    );
  const canvasFolderPages = contentSpecs("folder");
  const canvasFilePages = contentSpecs("file");
  const canvasFolderQueries = useQueries({
    queries: canvasFolderPages.map(({ parentId, offset }) => {
      const input = folderPageInput(parentId, offset);
      const name = contentQuery(parentId);
      return folderList.query(
        scope,
        { ...input, query: { ...input.query, ...(name ? { name } : {}) } },
        { staleTime: 30_000, enabled: ancestorStatus === "ready" },
      );
    }),
  });
  const canvasFileQueries = useQueries({
    queries: canvasFilePages.map(({ parentId, offset }) => {
      const input = folderPageInput(parentId, offset);
      const name = contentQuery(parentId);
      return fileList.query(
        scope,
        { ...input, query: { ...input.query, tagMode: "all", ...(name ? { name } : {}) } },
        { staleTime: 30_000, enabled: ancestorStatus === "ready" },
      );
    }),
  });
  function canvas(parentId: string) {
    const folders = canvasFolderQueries.filter(
      (_, index) => canvasFolderPages[index]?.parentId === parentId,
    );
    const files = canvasFileQueries.filter(
      (_, index) => canvasFilePages[index]?.parentId === parentId,
    );
    const rows = new Map<string, ReturnType<typeof toLibraryFile>>();
    for (const folder of folders.flatMap((result) => result.data?.items ?? []))
      if (folder.parentId === (parentId || null)) rows.set(folder.id, toLibraryFolder(folder));
    for (const file of files.flatMap((result) => result.data?.items ?? []))
      if (file.folderId === (parentId || null)) rows.set(file.id, toLibraryFile(file));
    const queries = [...folders, ...files];
    let status: FolderBranch["status"] = "ready";
    if (ancestorStatus === "error" || queries.some((result) => result.isError)) status = "error";
    else if (ancestorStatus !== "ready" || folders[0]?.isPending || files[0]?.isPending)
      status = "loading";
    const loadingMore = status === "ready" && queries.some((result) => result.isPending);
    const lastFolder = folders.filter((result) => result.data).at(-1)?.data;
    const lastFile = files.filter((result) => result.data).at(-1)?.data;
    const moreFolders = Boolean(
      lastFolder && lastFolder.offset + lastFolder.items.length < lastFolder.total,
    );
    const moreFiles = Boolean(lastFile && lastFile.offset + lastFile.items.length < lastFile.total);
    return {
      items: sortLibraryItems([...rows.values()], sortCriterion, sortDirection, locale),
      status,
      loadingMore,
      hasMore: status === "ready" && (moreFolders || moreFiles),
      onLoadMore: () => {
        if (loadingMore) return;
        if (moreFolders) actions.loadMoreContent(contentKey(parentId, "folder"), folderPageSize);
        if (moreFiles) actions.loadMoreContent(contentKey(parentId, "file"), folderPageSize);
      },
      onRetry: () => {
        for (const result of [...ancestryQueries, ...queries])
          if (result.isError) void result.refetch();
      },
    };
  }
  const virtualInput = {
    scope,
    q,
    contentPageCounts,
    actions,
    sortCriterion,
    sortDirection,
    locale,
  };
  const categoryListing = useLibraryCategoryListing({
    ...virtualInput,
    enabled: perspective === "categories",
    category: categoryKey,
  });
  const tagListing = useLibraryTagListing({
    ...virtualInput,
    enabled: perspective === "tag",
    tagId,
    activeTagId: activeTag?.id,
    tagStatus,
    onRetryTags: () => void tagsQuery.refetch(),
  });
  const emptyListing = {
    items: [],
    status: "ready" as const,
    hasMore: false,
    loadingMore: false,
    onLoadMore: () => undefined,
    onRetry: () => undefined,
  };
  const listings = {
    domains: canvas(currentParent),
    categories: categoryListing,
    tag: tagListing,
    products: emptyListing,
    bin: emptyListing,
  };
  const listing = listings[perspective];
  const perspectiveName =
    perspective === "tag"
      ? (activeTag?.name ?? t("tags"))
      : perspective === "categories" && categoryKey
        ? categoryLabels(categoryKey)
        : t(perspective);
  let emptyLabel = t("empty");
  if (perspective === "products") emptyLabel = t("noProducts");
  else if (perspective === "bin") emptyLabel = t("binUnavailable");

  const viewLabels: ExplorerViewLabels = {
    loading: t("loading"),
    error:
      perspective === "tag" && tagStatus === "ready" && !activeTag
        ? t("tagUnavailable")
        : t("error"),
    retry: t("retry"),
    empty: emptyLabel,
    emptyKind:
      perspective === "products"
        ? "products"
        : perspective === "tag"
          ? "tags"
          : perspective === "bin"
            ? "bin"
            : "folder",
    emptyDescription:
      perspective === "domains"
        ? t("emptyDescription")
        : perspective === "bin"
          ? t("binUnavailableDescription")
          : undefined,
    folder: t("folders"),
    file: t("file"),
    name: t("name"),
    kind: t("kind"),
    size: t("size"),
    sizeOrItems: t("sizeOrItems"),
    formatItemCount: (count: number) => t("itemCount", { count }),
    updated: t("updated"),
    items: t("items"),
    columns: t("columns"),
    loadMore: t("loadMore"),
  };
  const viewProps = {
    ...listing,
    locale,
    labels: viewLabels,
    selectedId: selectedItemId,
    onSelect: actions.selectItem,
    onOpen: (item: ExplorerItem) => {
      if (item.kind === "folder") selectFolder(item.id);
      else {
        if (!z.uuid().safeParse(item.id).success) return;
        actions.selectItem(item.id);
        if (fileId !== item.id)
          void navigate({
            to: urlRegistry.web.library.path,
            params: { locale },
            search: (previous) => ({ ...previous, fileId: item.id, fileAction: undefined }),
          });
      }
    },
  };
  const columns =
    perspective === "domains"
      ? contentParents.map((parentId, index) => ({
          id: parentId || "root",
          label: parentId
            ? (ancestors.find((node) => node.id === parentId)?.name ?? t("folders"))
            : t("root"),
          ...canvas(parentId),
          selectedId: contentParents[index + 1] ?? selectedItemId,
        }))
      : [
          {
            id: perspective === "tag" ? (activeTag?.id ?? "tag") : perspective,
            label: perspectiveName,
            ...listing,
            selectedId: selectedItemId,
          },
        ];
  const viewComponents = {
    icons: ExplorerIconsView,
    list: ExplorerListView,
  };
  const ContentView = viewComponents[view === "columns" ? "list" : view];
  const content =
    view === "columns" ? (
      <ExplorerColumnsView {...viewProps} columns={columns} />
    ) : (
      <ContentView {...viewProps} />
    );

  useEffect(() => {
    const history = browserFolderNavigation();
    const refresh = actions.refreshHistory;
    history?.addEventListener("currententrychange", refresh);
    window.addEventListener("pageshow", refresh);
    window.addEventListener("popstate", refresh);
    return () => {
      history?.removeEventListener("currententrychange", refresh);
      window.removeEventListener("pageshow", refresh);
      window.removeEventListener("popstate", refresh);
    };
  }, [actions]);
  // Router location is subscribed so history navigation refreshes when the URL changes.
  void location.href;
  void historyRevision;
  const history = browserFolderNavigation();
  const canBack = Boolean(adjacentFolderHistory(history, canonicalHref, -1));
  const canForward = Boolean(adjacentFolderHistory(history, canonicalHref, 1));
  function traverse(direction: -1 | 1) {
    const navigation = browserFolderNavigation();
    const entry = adjacentFolderHistory(navigation, canonicalHref, direction);
    if (entry && navigation)
      void navigation.traverseTo(entry.key).finished.catch(actions.refreshHistory);
  }
  function toggleFolder(id: string) {
    if (!z.uuid().safeParse(id).success) return;
    actions.toggleFolder(id, expandedIds.has(id), folderId);
  }
  function selectFolder(next?: string, preserveSearch = false) {
    if (next !== undefined && !z.uuid().safeParse(next).success) return;
    if (next === folderId && perspective === "domains") return;
    void navigate({
      to: urlRegistry.web.library.path,
      params: { locale },
      search: {
        expandedFolders,
        collapsedSections,
        asideCollapsed,
        treeOpen: next ? undefined : (treeOpen ?? Boolean(folderId)),
        ...(next ? { folderId: next } : {}),
        ...(view !== "icons" ? { view } : {}),
        ...(preserveSearch && q ? { q } : {}),
      },
    });
  }
  function selectPerspective(next: ExplorerPerspective | "tag", nextTagId?: string) {
    if (next === "tag" && !(nextTagId && ownerTags.some((tag) => tag.id === nextTagId))) return;
    if (next === perspective && nextTagId === tagId && folderId === undefined && !categoryKey)
      return;
    actions.selectItem(undefined);
    void navigate({
      to: urlRegistry.web.library.path,
      params: { locale },
      search: {
        expandedFolders,
        collapsedSections,
        asideCollapsed,
        treeOpen: treeOpen ?? Boolean(folderId),
        ...(next !== "domains" ? { perspective: next } : {}),
        ...(next === "tag" && nextTagId ? { tagId: nextTagId } : {}),
        ...(view !== "icons" ? { view } : {}),
        ...(q ? { q } : {}),
      },
    });
  }
  async function resolveChildName(parentId: string, name: string, signal: AbortSignal) {
    if (name.length > 200 || signal.aborted) return undefined;
    const matches = new Set<string>();
    let offset = 0;
    let total = 0;
    do {
      const request = folderPageInput(parentId, offset);
      const page = await folderList.call(
        scope,
        { ...request, query: { ...request.query, name } },
        signal,
      );
      for (const item of page.items) {
        if (item.name === name && item.parentId === (parentId || null)) matches.add(item.id);
      }
      if (matches.size > 1 || signal.aborted || (page.items.length === 0 && offset < page.total))
        return undefined;
      total = page.total;
      offset += page.items.length;
    } while (offset < total && offset < 1000);
    return offset >= total && matches.size === 1 ? [...matches][0] : undefined;
  }
  async function resolveNamePath(value: string, signal: AbortSignal) {
    const segments = value
      .split("/")
      .map((segment) => segment.trim())
      .filter(Boolean);
    const rootName = segments.shift();
    if (!(rootName === t("root") || rootName?.toLowerCase() === "library") || segments.length > 64)
      return undefined;
    let parentId = rootFolderKey;
    for (const name of segments) {
      const next = await resolveChildName(parentId, name, signal);
      if (next === undefined) return undefined;
      parentId = next;
    }
    return parentId;
  }
  async function navigateAddress(value: string, signal: AbortSignal) {
    try {
      const text = value.trim();
      if (!text || text.length > 4096) return false;
      const href = new URL(text, canonicalHref).href;
      let id = folderContextFromHref(href, canonicalHref, true);
      if (id === undefined) id = await resolveNamePath(text, signal);
      if (id === undefined) return false;
      if (id && !(await folderGet.call(scope, folderGetInput(id), signal))) return false;
      if (signal.aborted) return false;
      selectFolder(id || undefined, true);
      return true;
    } catch {
      return false;
    }
  }
  function loadMore(parentId?: string) {
    const key = parentId ?? rootFolderKey;
    if (!branches[key]?.hasMore) return;
    actions.loadMore(key, folderPageSize);
  }
  function retry(parentId?: string) {
    if (ancestorStatus === "error") {
      for (const result of ancestryQueries) {
        if (result.isError) void result.refetch();
      }
    }
    const key = parentId ?? rootFolderKey;
    for (const [index, result] of results.entries()) {
      if (pages[index]?.parentId === key && result.isError) void result.refetch();
    }
  }
  async function createFolder(name: string) {
    if (!canCreateFolder) throw new Error(t("error"));
    await create.mutateAsync({
      query: {},
      params: {},
      body: { name: name.trim(), parentId: folderId ?? null },
    });
    if (folderId !== undefined) actions.expandFolder(folderId);
    // Mutation hook invalidates the folder domain; ensure the actual parent first page
    // is also loaded when previously collapsed. Newest-created folders sort first.
    const key = folderId ?? rootFolderKey;
    // The create mutation has already succeeded. A follow-up read failure must not
    // reopen the mutation form and encourage duplicate creation; branch status exposes retry.
    void client
      .fetchQuery(folderList.query(scope, folderPageInput(key, 0), { staleTime: 0 }))
      .catch(() => undefined);
  }
  async function refreshExplorer() {
    const toastId = feedback.begin(t("refresh"), t("refreshing"));
    try {
      const domains = new Set([
        folderList.domain,
        fileList.domain,
        tagsList.domain,
        categoriesList.domain,
      ]);
      await Promise.all(
        [...domains].map((domain) =>
          client.refetchQueries(
            { queryKey: domainKey(scope, domain), type: "active" },
            { throwOnError: true },
          ),
        ),
      );
      feedback.finish(toastId, "success", t("refreshed"));
    } catch {
      feedback.finish(toastId, "error", t("refreshFailed"));
    }
  }
  return (
    <>
      <ExplorerLayout
        folderId={folderId}
        navigationKey={JSON.stringify([perspective, tagId, categoryKey, folderId])}
        showFolderSelection={perspective === "domains" && folderId !== undefined}
        content={
          perspective === "categories" ? (
            <div className="flex min-h-0 min-w-0 flex-1 flex-col">
              <div className="flex min-w-0 flex-wrap items-end gap-2 border-b p-3">
                <menuSelectPlugin.Component
                  label={t("taxonomy.category")}
                  className="min-w-36 flex-1 sm:max-w-72"
                  placeholder={t("taxonomy.allCategories")}
                  value={categoryKey ?? null}
                  disabled={categoryListing.summary.isPending || categoryListing.summary.isError}
                  options={[
                    ...categories.map((value) => ({
                      value,
                      label: `${categoryLabels(value)} (${categoryListing.summary.data?.items.find((row) => row.key === value)?.count ?? 0})`,
                    })),
                    {
                      value: "uncategorized",
                      label: `${categoryLabels("uncategorized")} (${categoryListing.summary.data?.uncategorized ?? 0})`,
                    },
                  ]}
                  onValueChange={(value) => {
                    const parsed = z.enum([...categories, "uncategorized"]).safeParse(value);
                    actions.selectItem(undefined);
                    void navigate({
                      to: urlRegistry.web.library.path,
                      params: { locale },
                      search: (previous) => ({
                        ...previous,
                        categoryKey: parsed.success ? parsed.data : undefined,
                        fileId: undefined,
                        fileAction: undefined,
                      }),
                    });
                  }}
                />
                {categoryListing.summary.isError && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void categoryListing.summary.refetch()}
                  >
                    {t("retry")}
                  </Button>
                )}
                <p className="text-xs text-muted-foreground">{t("taxonomy.categoryDescription")}</p>
              </div>
              {content}
            </div>
          ) : (
            content
          )
        }
        perspectives={
          <ExplorerPerspectives
            value={
              perspective === "tag" || (perspective === "domains" && folderId !== undefined)
                ? undefined
                : perspective
            }
            onChange={selectPerspective}
            labels={{
              perspectives: t("perspectives"),
              domains: t("domains"),
              categories: t("categories"),
              products: t("products"),
              bin: t("bin"),
            }}
          />
        }
        tagPerspectives={
          <>
            <ExplorerTagPerspectives
              tags={ownerTags}
              selectedTagId={tagId}
              status={tagStatus}
              onSelectTag={(id) => selectPerspective("tag", id)}
              onRetry={() => void tagsQuery.refetch()}
              labels={{
                tags: t("tags"),
                noTags: t("noTags"),
                loading: t("loading"),
                error: t("error"),
                retry: t("retry"),
              }}
            />
            {canWrite && (
              <Button
                variant="ghost"
                size="sm"
                className="w-full justify-start"
                onClick={() => setTagManagerOpen(true)}
              >
                {t("taxonomy.manageTags")}
              </Button>
            )}
          </>
        }
        disabledSortCriteria={["lastOpened"]}
        locale={locale}
        ancestors={ancestors}
        branches={branches}
        expandedIds={expandedIds}
        onToggleFolder={toggleFolder}
        onSelectFolder={selectFolder}
        onLoadMore={loadMore}
        onRetry={retry}
        canBack={canBack}
        canForward={canForward}
        onBack={() => traverse(-1)}
        onForward={() => traverse(1)}
        onRefresh={refreshExplorer}
        rootHref={rootHref}
        folderHref={folderHref}
        onAddressNavigate={navigateAddress}
        view={view}
        search={q}
        onViewChange={(value) => {
          void navigate({
            to: urlRegistry.web.library.path,
            params: { locale },
            replace: true,
            search: (previous) => ({ ...previous, view: value }),
          });
        }}
        searchResults={{
          items: searchItems,
          status: searchStatus,
          labels: {
            search: t("search"),
            clear: t("closeSearch"),
            folders: t("folders"),
            files: t("file"),
            loading: t("loading"),
            error: t("error"),
            empty: t("empty"),
          },
          onSelect: (item) => {
            if (item.kind === "folder") selectFolder(item.id);
            else
              void navigate({
                to: urlRegistry.web.library.path,
                params: { locale },
                search: (previous) => ({ ...previous, fileId: item.id, q: undefined }),
              });
          },
        }}
        ancestorStatus={ancestorStatus}
        canCreateFolder={canCreateFolder}
        renderCreateFolder={({ open, onOpenChange, anchor }) => (
          <LibraryNewFolderDialog
            anchor={anchor}
            open={open}
            onOpenChange={onOpenChange}
            locale={locale}
            onCreateFolder={createFolder}
            labels={{
              newFolder: t("newFolder"),
              newFolderDescription: t("newFolderDescription"),
              folderName: t("folderName"),
              create: t("create"),
              cancel: t("cancel"),
              requiredName: t("requiredName"),
              invalidName: t("invalidName"),
              createFailed: t("createFailed"),
            }}
          />
        )}
        labels={{
          explorer: t("title"),
          maximize: t("maximize"),
          restore: t("restore"),
          folders: t("folders"),
          content: t("content"),
          root: t("root"),
          back: t("back"),
          forward: t("forward"),
          refresh: t("refresh"),
          loading: t("loading"),
          error: t("error"),
          retry: t("retry"),
          empty: t("empty"),
          loadMore: t("loadMore"),
          expandFolder: t("expandFolder"),
          collapseFolder: t("collapseFolder"),
          breadcrumb: t("breadcrumb"),
          moreAncestors: t("moreAncestors"),
          newFolder: t("newFolder"),
          cancel: t("cancel"),
          editAddress: t("editAddress"),
          address: t("address"),
          invalidAddress: t("invalidAddress"),
          search: t("search"),
          closeSearch: t("closeSearch"),
          settings: t("settings"),
          collapseAside: t("collapseAside"),
          expandAside: t("expandAside"),
          sort: {
            title: t("sortTitle"),
            sortBy: t("sortBy"),
            direction: t("sortDirection"),
            criteria: {
              name: t("sortName"),
              kind: t("sortKind"),
              size: t("sortSize"),
              dateAdded: t("sortDateAdded"),
              dateModified: t("sortDateModified"),
              lastOpened: t("sortLastOpened"),
              tags: t("sortTags"),
            },
            directions: { ascending: t("sortAscending"), descending: t("sortDescending") },
          },
          viewModes: {
            icons: t("viewIcons"),
            list: t("viewList"),
            columns: t("viewColumns"),
          },
        }}
      />
      {canWrite && tagManagerOpen && (
        <LibraryTagManager scope={scope} open={tagManagerOpen} onOpenChange={setTagManagerOpen} />
      )}
      {fileId && (
        <LibraryFileDetailsDialog
          key={fileId}
          open={true}
          onOpenChange={(open) => {
            if (!open) closeFile();
          }}
          locale={locale}
          status={fileDetailsStatus}
          file={validatedFile}
          taxonomy={
            validatedFile ? (
              <LibraryFileTaxonomy scope={scope} fileId={validatedFile.id} canWrite={canWrite} />
            ) : undefined
          }
          restoringOriginalName={restoreName.isPending}
          onRestoreOriginalName={
            canWrite && validatedFile && validatedFile.originalFileName
              ? () => {
                  if (!restoreName.isPending)
                    restoreName.mutate({
                      query: {},
                      params: { id: validatedFile.id },
                      body: { restoreOriginalName: true },
                    });
                }
              : undefined
          }
          labels={{
            file: t("file"),
            fileDetails: t("fileDetails"),
            originalName: t("originalName"),
            restoreOriginalName: t("restoreOriginalName"),
            restoringOriginalName: t("restoringOriginalName"),
            loading: t("loading"),
            error: t("error"),
            size: t("size"),
            bytes: (count) => t("bytes", { count }),
            mimeType: t("mimeType"),
            updated: t("updated"),
            close: t("close"),
          }}
        />
      )}
    </>
  );
}
