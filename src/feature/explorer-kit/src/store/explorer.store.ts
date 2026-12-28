import { createStore } from "zustand/vanilla";

const emptyAddress = { editing: false, value: "", invalid: false, pending: false } as const;

type AddressState = { editing: boolean; value: string; invalid: boolean; pending: boolean };
export const explorerSortCriteria = [
  "name",
  "kind",
  "size",
  "dateAdded",
  "dateModified",
  "lastOpened",
  "tags",
] as const;
export const explorerSortDirections = ["ascending", "descending"] as const;
export type ExplorerSortCriterion = (typeof explorerSortCriteria)[number];
export type ExplorerSortDirection = (typeof explorerSortDirections)[number];
export type ExplorerSidebarGroupId = "views" | "folders" | "tags";
type CollapsedState = { selected: string | undefined; ids: ReadonlySet<string> };

export type ExplorerDisclosurePreferences = {
  rootExpanded: boolean;
  asideCollapsed: boolean;
  opened: string[];
  closedAt?: string | undefined;
  closedAncestors: string[];
  sidebarGroups: Record<ExplorerSidebarGroupId, boolean>;
};

export type ExplorerActions = {
  syncFolder: (folderId?: string) => void;
  toggleRoot: () => void;
  setAsideCollapsed: (collapsed: boolean) => void;
  openAsideGroup: (id: ExplorerSidebarGroupId) => void;
  toggleFolder: (id: string, closing: boolean, selected?: string) => void;
  expandFolder: (id: string) => void;
  loadMore: (parentId: string, pageSize: number) => void;
  setFocused: (id: string) => void;
  selectItem: (id?: string) => void;
  loadMoreContent: (key: string, pageSize: number) => void;
  setNewFolderOpen: (open: boolean) => void;
  beginAddress: (value: string) => void;
  setAddressValue: (value: string) => void;
  cancelAddress: () => void;
  startAddressRequest: () => AbortSignal | undefined;
  finishAddressRequest: (signal: AbortSignal, success: boolean) => void;
  setSearchDraft: (draft?: string) => void;
  setSearchOpen: (open: boolean) => void;
  setSettingsOpen: (open: boolean) => void;
  setSortCriterion: (criterion: ExplorerSortCriterion) => void;
  setSortDirection: (direction: ExplorerSortDirection) => void;
  refreshHistory: () => void;
  beginRefresh: () => boolean;
  finishRefresh: () => void;
  toggleMaximized: () => void;
  setSidebarGroupOpen: (group: ExplorerSidebarGroupId, open: boolean) => void;
};

export type ExplorerState = {
  opened: ReadonlySet<string>;
  rootExpanded: boolean;
  asideCollapsed: boolean;
  collapsed: CollapsedState;
  pageCounts: Readonly<Record<string, number>>;
  focusedId: string;
  selectedItemId: string | undefined;
  contentPageCounts: Readonly<Record<string, number>>;
  newFolderOpen: boolean;
  address: AddressState;
  searchDraft: string | undefined;
  searchOpen: boolean;
  settingsOpen: boolean;
  sortCriterion: ExplorerSortCriterion;
  sortDirection: ExplorerSortDirection;
  historyRevision: number;
  refreshPending: boolean;
  maximized: boolean;
  sidebarGroups: Readonly<Record<ExplorerSidebarGroupId, boolean>>;
  actions: ExplorerActions;
};

/** Ephemeral explorer interactions only; URLs and React Query remain authoritative. */
export function createExplorerStore(
  initialFolderId?: string,
  preferences?: ExplorerDisclosurePreferences,
) {
  let addressRequest: AbortController | undefined;
  function abortAddress() {
    addressRequest?.abort();
    addressRequest = undefined;
  }
  return createStore<ExplorerState>()((set, get) => {
    function changeExpansion(id: string, closing: boolean, selected?: string) {
      const current = get();
      const opened = new Set(current.opened);
      const ids = new Set(current.collapsed.selected === selected ? current.collapsed.ids : []);
      if (closing) {
        opened.delete(id);
        ids.add(id);
      } else {
        opened.add(id);
        ids.delete(id);
      }
      set({ opened, collapsed: { selected, ids } });
    }
    const actions: ExplorerActions = {
      syncFolder: (folderId) => {
        if (get().collapsed.selected === folderId) return;
        abortAddress();
        set({
          collapsed: { selected: folderId, ids: new Set() },
          ...(folderId ? { rootExpanded: true } : {}),
          address: emptyAddress,
          newFolderOpen: false,
          selectedItemId: undefined,
          searchDraft: undefined,
          searchOpen: false,
          settingsOpen: false,
        });
      },
      toggleRoot: () => set({ rootExpanded: !get().rootExpanded }),
      setAsideCollapsed: (asideCollapsed) => set({ asideCollapsed }),
      openAsideGroup: (id) =>
        set({ asideCollapsed: false, sidebarGroups: { ...get().sidebarGroups, [id]: true } }),
      toggleFolder: changeExpansion,
      expandFolder: (id) => changeExpansion(id, false, get().collapsed.selected),
      loadMore: (parentId, pageSize) => {
        const previous = get().pageCounts;
        const count = previous[parentId] ?? 1;
        if (count * pageSize <= 1_000_000)
          set({ pageCounts: { ...previous, [parentId]: count + 1 } });
      },
      setFocused: (id) => set({ focusedId: id }),
      selectItem: (id) => set({ selectedItemId: id }),
      loadMoreContent: (key, pageSize) => {
        const previous = get().contentPageCounts;
        const count = previous[key] ?? 1;
        if (count * pageSize <= 1_000_000)
          set({ contentPageCounts: { ...previous, [key]: count + 1 } });
      },
      setNewFolderOpen: (open) => set({ newFolderOpen: open }),
      beginAddress: (value) => {
        abortAddress();
        set({ address: { editing: true, value, invalid: false, pending: false } });
      },
      setAddressValue: (value) => {
        const current = get().address;
        if (current.editing && !current.pending)
          set({ address: { ...current, value, invalid: false } });
      },
      cancelAddress: () => {
        abortAddress();
        set({ address: emptyAddress });
      },
      startAddressRequest: () => {
        const current = get().address;
        if (!current.editing || current.pending) return undefined;
        abortAddress();
        addressRequest = new AbortController();
        set({ address: { ...current, pending: true, invalid: false } });
        return addressRequest.signal;
      },
      finishAddressRequest: (signal, success) => {
        if (addressRequest?.signal !== signal || signal.aborted) return;
        addressRequest = undefined;
        set({
          address: success ? emptyAddress : { ...get().address, pending: false, invalid: true },
        });
      },
      setSearchDraft: (draft) => set({ searchDraft: draft }),
      setSearchOpen: (searchOpen) => set({ searchOpen }),
      setSettingsOpen: (settingsOpen) => set({ settingsOpen }),
      setSortCriterion: (criterion) => set({ sortCriterion: criterion }),
      setSortDirection: (direction) => set({ sortDirection: direction }),
      refreshHistory: () => set({ historyRevision: get().historyRevision + 1 }),
      beginRefresh: () => {
        if (get().refreshPending) return false;
        set({ refreshPending: true });
        return true;
      },
      finishRefresh: () => set({ refreshPending: false }),
      toggleMaximized: () => set({ maximized: !get().maximized }),
      setSidebarGroupOpen: (group, open) =>
        set({ sidebarGroups: { ...get().sidebarGroups, [group]: open } }),
    };
    return {
      opened: new Set(preferences?.opened),
      asideCollapsed: preferences?.asideCollapsed ?? false,
      rootExpanded:
        initialFolderId && preferences?.closedAt !== initialFolderId
          ? true
          : (preferences?.rootExpanded ?? false),
      collapsed: {
        selected: initialFolderId,
        ids: new Set(preferences?.closedAt === initialFolderId ? preferences?.closedAncestors : []),
      },
      pageCounts: {},
      focusedId: "",
      selectedItemId: undefined,
      contentPageCounts: {},
      newFolderOpen: false,
      address: emptyAddress,
      searchDraft: undefined,
      searchOpen: false,
      settingsOpen: false,
      sortCriterion: "name",
      sortDirection: "ascending",
      historyRevision: 0,
      refreshPending: false,
      maximized: false,
      sidebarGroups: preferences?.sidebarGroups ?? { views: true, folders: true, tags: true },
      actions,
    };
  });
}
