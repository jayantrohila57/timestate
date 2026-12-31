import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  ExplorerLayout,
  ExplorerPerspectives,
  type ExplorerProps,
  ExplorerProvider,
  ExplorerTagPerspectives,
} from "@timestate/feature-explorer-kit";
import { TooltipProvider } from "@timestate/packages-ui/components/tooltip";

afterEach(cleanup);
const labels: ExplorerProps["labels"] = {
  explorer: "Library",
  folders: "Folders",
  content: "Contents",
  root: "Home",
  back: "Back",
  forward: "Forward",
  refresh: "Refresh",
  maximize: "Maximize",
  restore: "Restore",
  loading: "Loading",
  error: "Error",
  retry: "Retry",
  empty: "Empty",
  loadMore: "More",
  expandFolder: "Expand",
  collapseFolder: "Collapse",
  breadcrumb: "Breadcrumb",
  moreAncestors: "Ancestors",
  newFolder: "New folder",
  cancel: "Cancel",
  editAddress: "Edit address",
  address: "Address",
  invalidAddress: "Invalid",
  search: "Search",
  closeSearch: "Close search",
  settings: "Settings",
  collapseAside: "Collapse aside",
  expandAside: "Expand aside",
  viewModes: { icons: "Grid", list: "List", columns: "Columns" },
  sort: {
    title: "Sort",
    sortBy: "By",
    direction: "Direction",
    criteria: {
      name: "Name",
      kind: "Kind",
      size: "Size",
      dateAdded: "Added",
      dateModified: "Modified",
      lastOpened: "Opened",
      tags: "Tags",
    },
    directions: { ascending: "Ascending", descending: "Descending" },
  },
};
function setup() {
  const perspective = vi.fn(),
    tag = vi.fn(),
    select = vi.fn(),
    view = vi.fn(),
    refresh = vi.fn(async () => {});
  const props: ExplorerProps = {
    labels,
    locale: "en-IN",
    ancestors: [],
    branches: {
      "": {
        items: [{ id: "qa-folder", parentId: null, name: "Banking" }],
        status: "ready",
        hasMore: false,
      },
    },
    expandedIds: new Set(),
    onToggleFolder: vi.fn(),
    onSelectFolder: select,
    onLoadMore: vi.fn(),
    onRetry: vi.fn(),
    canBack: true,
    canForward: false,
    onBack: vi.fn(),
    onForward: vi.fn(),
    onRefresh: refresh,
    rootHref: "/library",
    folderHref: (id) => `/library?folderId=${id ?? ""}`,
    onAddressNavigate: vi.fn(async () => true),
    view: "icons",
    search: "",
    searchResults: {
      items: [],
      status: "idle",
      onSelect: vi.fn(),
      labels: {
        search: "Search",
        clear: "Clear",
        folders: "Folders",
        files: "Files",
        loading: "Loading",
        error: "Error",
        empty: "Empty",
      },
    },
    onViewChange: view,
    canCreateFolder: true,
    content: <button type="button">Folder row</button>,
    perspectives: (
      <ExplorerPerspectives
        value="domains"
        onChange={perspective}
        labels={{
          perspectives: "Perspectives",
          domains: "Domains",
          categories: "Categories",
          products: "Products",
          bin: "Trash",
        }}
      />
    ),
    tagPerspectives: (
      <ExplorerTagPerspectives
        tags={[{ id: "tag-a", name: "Reports" }]}
        status="ready"
        onSelectTag={tag}
        onRetry={vi.fn()}
        labels={{
          tags: "Tags",
          noTags: "No tags",
          loading: "Loading",
          error: "Error",
          retry: "Retry",
        }}
      />
    ),
  };
  const v = render(
    <TooltipProvider>
      <ExplorerProvider
        actorKey="fixture"
        disclosures={{
          rootExpanded: true,
          asideCollapsed: true,
          opened: [],
          closedAncestors: [],
          sidebarGroups: { views: true, folders: true, tags: true },
        }}
      >
        <ExplorerLayout {...props} />
      </ExplorerProvider>
    </TooltipProvider>,
  );
  return { v, perspective, tag, select, view, refresh, props };
}
describe("continuous Library toolbar", () => {
  it("moves the sidebar tree and real perspectives to a toolbar popup, preserves prior collapsed preference safely", () => {
    const { tag, perspective, view, select, props } = setup();
    expect(document.querySelector('[data-slot="library-folder-tree"]')).toBeNull();
    const toolbar = document.querySelector('[data-slot="library-toolbar"]');
    const breadcrumbs = document.querySelector('[data-slot="library-breadcrumb-row"]');
    expect(toolbar?.contains(breadcrumbs)).toBe(true);
    const surface = document.querySelector('[data-slot="library-explorer-main"]');
    expect(surface?.className).toContain("border-border");
    expect(surface?.className).toContain("bg-muted/35");
    expect(screen.getByRole("button", { name: "List" }).className).toContain("sm:size-7");
    expect(screen.getByRole("button", { name: "Back" }).className).toContain("sm:size-7");
    expect(screen.getByRole("button", { name: "Folders" }).className).toContain("sm:h-7");
    expect(screen.getByRole("button", { name: "Folder row" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "List" }));
    expect(view).toHaveBeenCalledWith("list");
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(props.onBack).toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Folders" }));
    const menu = screen.getByRole("dialog", { name: "Folders" });
    fireEvent.click(within(menu).getByRole("button", { name: "Trash" }));
    expect(perspective).toHaveBeenCalledWith("bin");
    fireEvent.click(within(menu).getByRole("button", { name: "Reports" }));
    expect(tag).toHaveBeenCalledWith("tag-a");
    fireEvent.keyDown(within(menu).getByRole("treeitem", { name: "Banking" }), { key: "Enter" });
    expect(select).toHaveBeenCalledWith("qa-folder");
  });
});
