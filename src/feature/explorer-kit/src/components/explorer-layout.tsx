import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  Columns3,
  Folder,
  FolderOpen,
  FolderPlus,
  LayoutGrid,
  Link2,
  List,
  Maximize2,
  Minimize2,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCw,
  Settings,
  X,
} from "lucide-react";
import {
  Fragment,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
  useEffect,
  useLayoutEffect,
  useRef,
} from "react";

import { BreadcrumbTrail } from "@timestate/feature-breadcrumbs-kit";
import { Button } from "@timestate/packages-ui/components/button";
import { Card, CardHeader, CardPanel, CardTitle } from "@timestate/packages-ui/components/card";
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@timestate/packages-ui/components/collapsible";
import { Group, GroupSeparator, GroupText } from "@timestate/packages-ui/components/group";
import { Input } from "@timestate/packages-ui/components/input";
import {
  Popover,
  PopoverPopup,
  PopoverTitle,
  PopoverTrigger,
} from "@timestate/packages-ui/components/popover";
import { ScrollArea } from "@timestate/packages-ui/components/scroll-area";
import { Separator } from "@timestate/packages-ui/components/separator";
import { Spinner } from "@timestate/packages-ui/components/spinner";
import {
  ToggleGroup,
  ToggleGroupItem,
  ToggleGroupSeparator,
} from "@timestate/packages-ui/components/toggle-group";
import { Tooltip, TooltipPopup, TooltipTrigger } from "@timestate/packages-ui/components/tooltip";

import { type ExplorerSortCriterion, useExplorerStore } from "../store/index.js";
import { ExplorerSearch, type ExplorerSearchProps } from "./explorer-search.js";
import { ExplorerSidebarGroup } from "./explorer-sidebar-group.js";
import { type ExplorerSortLabels, ExplorerSortMenu } from "./explorer-sort-menu.js";

export type ExplorerFolder = { id: string; parentId: string | null; name: string };
export type ExplorerFolderBranch = {
  items: readonly ExplorerFolder[];
  status: "loading" | "error" | "ready";
  hasMore: boolean;
};
export type ExplorerView = "icons" | "list" | "columns";

export type ExplorerLabels = {
  explorer: string;
  folders: string;
  content: string;
  root: string;
  back: string;
  forward: string;
  refresh: string;
  maximize: string;
  restore: string;
  loading: string;
  error: string;
  retry: string;
  empty: string;
  loadMore: string;
  expandFolder: string;
  collapseFolder: string;
  breadcrumb: string;
  moreAncestors: string;
  newFolder: string;
  cancel: string;
  editAddress: string;
  address: string;
  invalidAddress: string;
  search: string;
  closeSearch: string;
  settings: string;
  collapseAside: string;
  expandAside: string;
  viewModes: Record<ExplorerView, string>;
  sort: ExplorerSortLabels;
};

export type ExplorerProps = {
  folderId?: string | undefined;
  showFolderSelection?: boolean;
  labels: ExplorerLabels;
  locale: string;
  ancestors: readonly ExplorerFolder[];
  ancestorStatus?: "loading" | "error" | "ready";
  branches: Readonly<Record<string, ExplorerFolderBranch>>;
  expandedIds: ReadonlySet<string>;
  onToggleFolder: (id: string) => void;
  onSelectFolder: (id?: string) => void;
  onLoadMore: (parentId?: string) => void;
  onRetry: (parentId?: string) => void;
  canBack: boolean;
  canForward: boolean;
  onBack: () => void;
  onForward: () => void;
  onRefresh: () => Promise<void>;
  rootHref: string;
  folderHref: (id?: string) => string;
  onAddressNavigate: (value: string, signal: AbortSignal) => Promise<boolean>;
  view: ExplorerView;
  search: string;
  searchResults: ExplorerSearchProps;
  onViewChange: (view: ExplorerView) => void;
  canCreateFolder: boolean;
  disabledSortCriteria?: readonly ExplorerSortCriterion[] | undefined;
  content?: ReactNode;
  perspectives?: ReactNode;
  tagPerspectives?: ReactNode;
  renderCreateFolder?: (props: {
    anchor: RefObject<HTMLButtonElement | null>;
    open: boolean;
    onOpenChange: (open: boolean) => void;
  }) => ReactNode;
};

function ExplorerAddress({
  props,
  crumbs,
}: {
  props: ExplorerProps;
  crumbs: Parameters<typeof BreadcrumbTrail>[0]["items"];
}) {
  const { labels } = props;
  const { editing, value, invalid, pending } = useExplorerStore((state) => state.address);
  const actions = useExplorerStore((state) => state.actions);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (editing) input.current?.select();
  }, [editing]);
  function begin() {
    actions.beginAddress(
      [labels.root, ...props.ancestors.map((folder) => folder.name)].join(" / "),
    );
  }
  async function submit() {
    const signal = actions.startAddressRequest();
    if (!signal) return;
    const result = await props.onAddressNavigate(value, signal).catch(() => false);
    actions.finishAddressRequest(signal, result);
  }
  return (
    <GroupText className="h-7 w-full min-w-0 max-w-[240px] justify-start gap-1.5 overflow-hidden rounded-md bg-background px-2 text-xs dark:bg-input/32 before:rounded-[calc(var(--radius-md)-1px)] max-[480px]:col-span-2 max-[480px]:row-start-2 max-[480px]:max-w-none sm:h-6">
      <Link2
        aria-hidden
        className="pointer-events-none relative z-1 size-3 shrink-0 text-muted-foreground"
      />
      {editing ? (
        <>
          <Input
            nativeInput
            unstyled
            size="sm"
            ref={input}
            className="min-w-0 flex-1 [&_[data-slot=input]]:h-5 [&_[data-slot=input]]:px-0 [&_[data-slot=input]]:[font-size:var(--explorer-title-size,10px)] [&_[data-slot=input]]:[line-height:var(--explorer-title-line-height,12px)] [&_[data-slot=input]]:[font-weight:var(--explorer-title-weight,400)]"
            aria-label={labels.address}
            aria-invalid={invalid}
            aria-describedby={invalid ? "library-address-error" : undefined}
            value={value}
            readOnly={pending}
            onChange={(event) => actions.setAddressValue(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                event.preventDefault();
                actions.cancelAddress();
              } else if (event.key === "Enter") {
                event.preventDefault();
                void submit();
              }
            }}
          />
          {invalid && (
            <span
              id="library-address-error"
              role="alert"
              className="min-w-0 truncate text-xs text-destructive"
            >
              {labels.invalidAddress}
            </span>
          )}
          <Button
            variant="ghost"
            size="icon-xs"
            aria-label={labels.cancel}
            onClick={actions.cancelAddress}
          >
            <X aria-hidden />
          </Button>
        </>
      ) : (
        <>
          <Button
            variant="ghost"
            size="sm"
            aria-label={labels.editAddress}
            title={labels.editAddress}
            onClick={begin}
            className="absolute inset-0 size-full rounded-[inherit] hover:bg-transparent"
          />
          <div className="pointer-events-none relative z-1 min-w-0 flex-1 overflow-hidden [&_a]:pointer-events-auto [&_button]:pointer-events-auto">
            <BreadcrumbTrail
              items={crumbs}
              label={labels.breadcrumb}
              overflowLabel={labels.moreAncestors}
              maxVisible={3}
              className="min-w-0 max-w-full overflow-hidden [&_[data-slot=breadcrumb-list]_svg]:size-3.5 [&_[data-slot=breadcrumb-list]]:[font-size:var(--explorer-title-size,10px)] [&_[data-slot=breadcrumb-list]]:[line-height:var(--explorer-title-line-height,12px)] [&_[data-slot=breadcrumb-list]]:[font-weight:var(--explorer-title-weight,400)] [&_[data-slot=breadcrumb-list]]:min-w-0 [&_[data-slot=breadcrumb-list]]:flex-nowrap [&_[data-slot=breadcrumb-list]]:gap-1 [&_[data-slot=breadcrumb-list]]:overflow-hidden [&_[data-slot=breadcrumb-list]]:whitespace-nowrap [&_[data-slot=breadcrumb-item]]:min-w-0 [&_[data-slot=breadcrumb-item]]:overflow-hidden [&_[data-slot=breadcrumb-item]:has(button)]:shrink-0 [&_[data-slot=breadcrumb-separator]]:shrink-0 [&_[data-slot=breadcrumb-item]:last-child]:flex-1 [&_[data-slot=breadcrumb-link]]:max-w-full [&_[data-slot=breadcrumb-page]]:max-w-full [&_[data-slot=breadcrumb-link]>span]:min-w-0 [&_[data-slot=breadcrumb-link]>span]:truncate [&_[data-slot=breadcrumb-page]>span]:min-w-0 [&_[data-slot=breadcrumb-page]>span]:truncate [&_[data-slot=breadcrumb-page]>span]:max-w-full"
              separator={<span className="text-xs font-normal text-muted-foreground">/</span>}
              onNavigate={(href) =>
                props.onSelectFolder(
                  props.ancestors.find((entry) => props.folderHref(entry.id) === href)?.id,
                )
              }
            />
          </div>
          {props.ancestorStatus === "loading" && (
            <span className="sr-only" aria-live="polite">
              {labels.loading}
            </span>
          )}
        </>
      )}
    </GroupText>
  );
}

const viewIcons = {
  icons: LayoutGrid,
  list: List,
  columns: Columns3,
} as const;

function ExplorerActions({
  props,
  onNewFolder,
  newFolderAnchor,
  onToggleMaximized,
}: {
  props: ExplorerProps;
  onNewFolder: () => void;
  newFolderAnchor: RefObject<HTMLButtonElement | null>;
  onToggleMaximized: () => void;
}) {
  const { labels } = props;
  const sortCriterion = useExplorerStore((state) => state.sortCriterion);
  const sortDirection = useExplorerStore((state) => state.sortDirection);
  const actions = useExplorerStore((state) => state.actions);
  const maximized = useExplorerStore((state) => state.maximized);
  const settingsOpen = useExplorerStore((state) => state.settingsOpen);
  const newFolderOpen = useExplorerStore((state) => state.newFolderOpen);
  return (
    <div className="flex min-w-0 shrink-0 items-center justify-self-end gap-1 max-[480px]:col-start-2 max-[480px]:row-start-1 max-[480px]:justify-self-end max-[420px]:gap-0.5">
      <ExplorerSearch {...props.searchResults} />
      {props.canCreateFolder && props.renderCreateFolder && (
        <Separator orientation="vertical" className="mx-1 h-4 self-center" aria-hidden />
      )}
      <div className="flex w-7 justify-end sm:w-6">
        {props.canCreateFolder && props.renderCreateFolder && (
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="outline"
                  size="icon-sm"
                  aria-label={labels.newFolder}
                  aria-haspopup="dialog"
                  aria-expanded={newFolderOpen}
                  ref={newFolderAnchor}
                  onClick={onNewFolder}
                />
              }
            >
              <FolderPlus aria-hidden className="size-3.5" />
            </TooltipTrigger>
            <TooltipPopup>{labels.newFolder}</TooltipPopup>
          </Tooltip>
        )}
      </div>
      <Separator orientation="vertical" className="mx-1 h-4 self-center" aria-hidden />
      <ExplorerSortMenu
        criterion={sortCriterion}
        direction={sortDirection}
        labels={labels.sort}
        disabledCriteria={props.disabledSortCriteria ?? []}
        onCriterionChange={actions.setSortCriterion}
        onDirectionChange={actions.setSortDirection}
      />
      <Separator orientation="vertical" className="mx-1 h-4 self-center" aria-hidden />
      <ToggleGroup
        variant="outline"
        size="sm"
        value={[props.view]}
        aria-label={labels.breadcrumb}
        onValueChange={(values) => {
          const next = values[0];
          if (next && Object.hasOwn(viewIcons, next)) props.onViewChange(next as ExplorerView);
        }}
      >
        {(Object.keys(viewIcons) as ExplorerView[]).map((view, index) => {
          const Icon = viewIcons[view];
          return (
            <Fragment key={view}>
              {index > 0 && <ToggleGroupSeparator />}
              <Tooltip>
                <TooltipTrigger
                  render={
                    <ToggleGroupItem
                      value={view}
                      aria-label={labels.viewModes[view]}
                      className="h-7 min-w-7 rounded-md before:rounded-[calc(var(--radius-md)-1px)] sm:h-6 sm:min-w-6"
                    />
                  }
                >
                  <Icon aria-hidden className="size-3.5" />
                </TooltipTrigger>
                <TooltipPopup>{labels.viewModes[view]}</TooltipPopup>
              </Tooltip>
            </Fragment>
          );
        })}
      </ToggleGroup>
      <Separator orientation="vertical" className="mx-1 h-4 self-center" aria-hidden />
      <Popover open={settingsOpen} onOpenChange={actions.setSettingsOpen}>
        <Tooltip>
          <TooltipTrigger
            render={
              <PopoverTrigger
                render={<Button variant="outline" size="icon-sm" aria-label={labels.settings} />}
              />
            }
          >
            <Settings aria-hidden className="size-3.5" />
          </TooltipTrigger>
          <TooltipPopup>{labels.settings}</TooltipPopup>
        </Tooltip>
        <PopoverPopup align="end" className="w-48 p-3">
          <PopoverTitle className="text-xs font-medium">{labels.settings}</PopoverTitle>
        </PopoverPopup>
      </Popover>
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              variant="outline"
              size="icon-sm"
              aria-label={maximized ? labels.restore : labels.maximize}
              aria-pressed={maximized}
              onClick={onToggleMaximized}
            />
          }
        >
          {maximized ? (
            <Minimize2 aria-hidden className="size-3.5" />
          ) : (
            <Maximize2 aria-hidden className="size-3.5" />
          )}
        </TooltipTrigger>
        <TooltipPopup>{maximized ? labels.restore : labels.maximize}</TooltipPopup>
      </Tooltip>
    </div>
  );
}

export function ExplorerLayout(props: ExplorerProps) {
  const { labels, folderId, ancestors, branches, expandedIds } = props;
  const treeRef = useRef<HTMLUListElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const previousRect = useRef<DOMRect | null>(null);
  const maximizeAnimation = useRef<Animation | null>(null);
  const newFolderAnchor = useRef<HTMLButtonElement>(null);
  const savedScroll = useRef<{
    context: string;
    offsets: { element: HTMLElement; top: number; left: number; tree: boolean }[];
  } | null>(null);
  const focusedId = useExplorerStore((state) => state.focusedId);
  const newFolderOpen = useExplorerStore((state) => state.newFolderOpen);
  const asideCollapsed = useExplorerStore((state) => state.asideCollapsed);
  const setAsideCollapsed = useExplorerStore((state) => state.actions.setAsideCollapsed);
  const rootExpanded = useExplorerStore((state) => state.rootExpanded);
  const refreshPending = useExplorerStore((state) => state.refreshPending);
  const maximized = useExplorerStore((state) => state.maximized);
  const {
    setFocused: setFocusedId,
    setNewFolderOpen,
    toggleRoot,
    beginRefresh,
    finishRefresh,
    toggleMaximized,
  } = useExplorerStore((state) => state.actions);
  useEffect(() => {
    if (!maximized) return;
    const body = document.body.style.overflow;
    const html = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = body;
      document.documentElement.style.overflow = html;
    };
  }, [maximized]);
  const scrollContext = JSON.stringify([folderId ?? "", props.view, props.search]);
  function toggleExplorerMaximized() {
    previousRect.current = cardRef.current?.getBoundingClientRect() ?? null;
    maximizeAnimation.current?.cancel();
    if (!maximized && cardRef.current) {
      savedScroll.current = {
        context: scrollContext,
        offsets: [
          ...cardRef.current.querySelectorAll<HTMLElement>('[data-slot="scroll-area-viewport"]'),
        ].map((element) => ({
          element,
          top: element.scrollTop,
          left: element.scrollLeft,
          tree: Boolean(element.closest('[data-slot="library-folder-tree"]')),
        })),
      };
    }
    toggleMaximized();
  }
  useLayoutEffect(() => {
    const element = cardRef.current;
    const before = previousRect.current;
    previousRect.current = null;
    if (!(element && before) || window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;
    const after = element.getBoundingClientRect();
    if (!(after.width && after.height)) return;
    maximizeAnimation.current = element.animate(
      [
        {
          transform: `translate(${before.left - after.left}px, ${before.top - after.top}px) scale(${before.width / after.width}, ${before.height / after.height})`,
          transformOrigin: "top left",
        },
        { transform: "none", transformOrigin: "top left" },
      ],
      { duration: 300, easing: "cubic-bezier(.2,.65,.3,1)" },
    );
  }, [maximized]);
  useEffect(() => () => maximizeAnimation.current?.cancel(), []);
  useLayoutEffect(() => {
    if (maximized || !savedScroll.current) return;
    const snapshot = savedScroll.current;
    savedScroll.current = null;
    for (const offset of snapshot.offsets) {
      if (
        offset.element.isConnected &&
        cardRef.current?.contains(offset.element) &&
        (offset.tree || snapshot.context === scrollContext)
      ) {
        offset.element.scrollTop = offset.top;
        offset.element.scrollLeft = offset.left;
      }
    }
  }, [maximized, scrollContext]);
  function handleMaximizedKey(event: KeyboardEvent<HTMLDivElement>) {
    if (!maximized || event.defaultPrevented || !event.currentTarget.contains(event.target as Node))
      return;
    if (event.key === "Escape") {
      event.preventDefault();
      toggleExplorerMaximized();
      return;
    }
    if (event.key !== "Tab") return;
    const focusable = [
      ...event.currentTarget.querySelectorAll<HTMLElement>(
        "button:not([disabled]), a[href], input:not([disabled]), [tabindex='0']",
      ),
    ].filter(
      (item) =>
        item.tabIndex >= 0 &&
        item.getClientRects().length > 0 &&
        !item.closest('[aria-hidden="true"]'),
    );
    const first = focusable[0];
    const last = focusable.at(-1);
    if (event.shiftKey && event.target === first) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && event.target === last) {
      event.preventDefault();
      first?.focus();
    }
  }
  const root = { id: "", name: labels.root, parentId: null };
  const crumbs = [
    { id: "library", label: labels.root, href: props.rootHref },
    ...ancestors.map((folder) => ({
      id: folder.id,
      label: folder.name,
      href: props.folderHref(folder.id),
    })),
  ];
  async function refresh() {
    if (!beginRefresh()) return;
    try {
      await props.onRefresh();
    } finally {
      finishRefresh();
    }
  }
  function focusNode(id: string) {
    const nodes = treeRef.current?.querySelectorAll<HTMLElement>("[role=treeitem]");
    const node = Array.from(nodes ?? []).find((node) => node.getAttribute("data-folder-id") === id);
    node?.focus();
  }
  function toggleTreeFolder(id: string) {
    if (id) props.onToggleFolder(id);
    else toggleRoot();
  }
  function handleKey(
    event: KeyboardEvent<HTMLLIElement>,
    folder: ExplorerFolder,
    expanded: boolean,
  ) {
    if (event.target !== event.currentTarget) return;
    const nodes = [...(treeRef.current?.querySelectorAll<HTMLElement>("[role=treeitem]") ?? [])];
    const index = nodes.indexOf(event.currentTarget);
    const right = props.locale === "ur-IN" ? "ArrowLeft" : "ArrowRight";
    const left = props.locale === "ur-IN" ? "ArrowRight" : "ArrowLeft";
    switch (event.key) {
      case "ArrowDown":
        nodes[index + 1]?.focus();
        break;
      case "ArrowUp":
        nodes[index - 1]?.focus();
        break;
      case "Home":
        nodes[0]?.focus();
        break;
      case "End":
        nodes.at(-1)?.focus();
        break;
      case right:
        if (!expanded) toggleTreeFolder(folder.id);
        else if (branches[folder.id]?.items[0]) focusNode(branches[folder.id]?.items[0]?.id ?? "");
        break;
      case left:
        if (expanded) toggleTreeFolder(folder.id);
        else if (folder.id) focusNode(folder.parentId ?? "");
        break;
      case "Enter":
      case " ":
        props.onSelectFolder(folder.id || undefined);
        break;
      default:
        return;
    }
    event.preventDefault();
    event.stopPropagation();
  }
  function renderBranch(parent: ExplorerFolder) {
    const branch = branches[parent.id];
    const id = parent.id || undefined;
    return (
      // biome-ignore lint/a11y/useSemanticElements: WAI-ARIA tree child group requires a nested list role.
      <ul role="group" className="ms-3 space-y-0.5 border-s ps-1">
        {branch?.items.map(renderNode)}
        {branch?.status === "loading" || !branch ? (
          <li
            role="none"
            className="flex h-6 min-w-0 items-center gap-1.5 px-1.5 text-[10px] leading-3 text-muted-foreground"
            aria-live="polite"
          >
            <Spinner className="size-3 shrink-0" aria-hidden />
            <span className="truncate">{labels.loading}</span>
          </li>
        ) : null}
        {branch?.status === "error" ? (
          <li role="none">
            <Card className="flex h-6 min-w-0 flex-row items-center gap-1 overflow-hidden px-1.5 text-[10px] leading-3 shadow-none before:hidden">
              <span role="alert" className="min-w-0 flex-1 truncate" title={labels.error}>
                {labels.error}
              </span>
              <Button
                variant="ghost"
                size="xs"
                className="h-5 shrink-0 px-1"
                onClick={() => props.onRetry(id)}
              >
                {labels.retry}
              </Button>
            </Card>
          </li>
        ) : null}
        {branch?.status === "ready" && branch.items.length === 0 && (
          <li
            role="none"
            className="flex h-6 items-center gap-1.5 px-1.5 text-[10px] leading-3 text-muted-foreground"
          >
            <Folder aria-hidden className="size-3 shrink-0" />
            <span className="truncate">{labels.empty}</span>
          </li>
        )}
        {branch?.status === "ready" && branch.hasMore && (
          <li role="none">
            <Button variant="ghost" size="xs" onClick={() => props.onLoadMore(id)}>
              {labels.loadMore}
            </Button>
          </li>
        )}
      </ul>
    );
  }
  function renderNode(folder: ExplorerFolder) {
    const expanded = folder.id ? expandedIds.has(folder.id) : rootExpanded;
    const selected = props.showFolderSelection !== false && (folderId ?? "") === folder.id;
    const Icon = expanded ? FolderOpen : Folder;
    return (
      <li
        key={folder.id || "root"}
        role="treeitem"
        aria-selected={selected}
        aria-expanded={expanded}
        aria-label={folder.name}
        tabIndex={focusedId === folder.id ? 0 : -1}
        data-folder-id={folder.id}
        className="rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
        onFocus={(event) => {
          if (event.target === event.currentTarget) setFocusedId(folder.id);
        }}
        onKeyDown={(event) => handleKey(event, folder, expanded)}
      >
        <Collapsible
          open={expanded}
          onOpenChange={(next) => {
            if (next !== expanded) toggleTreeFolder(folder.id);
          }}
        >
          <div
            className={`group/tree flex min-w-0 items-center rounded-sm ${selected ? "bg-sidebar-accent text-sidebar-accent-foreground" : "text-muted-foreground hover:bg-sidebar-accent/50"}`}
          >
            <CollapsibleTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon-xs"
                  className={`${folder.id ? "" : "order-last"} ${selected ? "text-sidebar-accent-foreground" : "text-muted-foreground group-hover/tree:text-foreground"}`}
                />
              }
              tabIndex={-1}
              aria-label={expanded ? labels.collapseFolder : labels.expandFolder}
              onClick={() => setFocusedId(folder.id)}
            >
              <ChevronRight
                aria-hidden
                className={`size-3 transition-transform ${expanded ? "rotate-90" : "rtl:rotate-180"}`}
              />
            </CollapsibleTrigger>
            <Button
              variant="ghost"
              size="sm"
              tabIndex={-1}
              className={`min-w-0 flex-1 justify-start gap-1.5 px-1.5 [font-size:var(--explorer-title-size,10px)] [line-height:var(--explorer-title-line-height,12px)] [font-weight:var(--explorer-title-weight,400)] ${selected ? "text-sidebar-accent-foreground" : "text-muted-foreground group-hover/tree:text-foreground"}`}
              onClick={() => {
                setFocusedId(folder.id);
                props.onSelectFolder(folder.id || undefined);
              }}
            >
              <Icon aria-hidden className="size-3.5 shrink-0" />
              <span className="truncate [font-size:var(--explorer-title-size,10px)] [line-height:var(--explorer-title-line-height,12px)] [font-weight:var(--explorer-title-weight,400)]">
                {folder.name}
              </span>
            </Button>
          </div>
          {expanded ? <CollapsiblePanel>{renderBranch(folder)}</CollapsiblePanel> : null}
        </Collapsible>
      </li>
    );
  }
  return (
    <>
      {maximized && <div aria-hidden="true" className="fixed inset-0 z-[39] bg-sidebar/90" />}
      <Card
        ref={cardRef}
        className={`library-explorer min-h-0 min-w-0 flex-1 overflow-hidden rounded-lg shadow-none before:hidden [--explorer-title-size:10px] [--explorer-title-line-height:12px] [--explorer-title-weight:400] ${maximized ? "fixed inset-1.5 z-40 h-auto w-auto shadow-xl/15 dark:shadow-black/40" : ""}`}
        data-slot="library-explorer"
        data-folder-selected={Boolean(folderId)}
        data-maximized={maximized}
        role={maximized ? "dialog" : undefined}
        aria-modal={maximized || undefined}
        aria-label={maximized ? labels.explorer : undefined}
        onKeyDown={handleMaximizedKey}
      >
        <CardHeader
          render={<header />}
          className="grid h-10 shrink-0 grid-rows-1 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-1.5 border-b px-2 py-1.5 max-[480px]:h-[72px] max-[480px]:gap-y-1 max-[480px]:grid-cols-[auto_minmax(0,1fr)] max-[480px]:grid-rows-2"
        >
          <CardTitle render={<h2>{labels.explorer}</h2>} className="sr-only" />
          <div className="flex min-w-0 shrink-0 items-center gap-1.5 max-[480px]:col-start-1 max-[480px]:row-start-1 max-[420px]:gap-1">
            <Group
              orientation="horizontal"
              aria-label={labels.breadcrumb}
              className="min-w-0 items-stretch"
            >
              <Tooltip>
                <TooltipTrigger
                  render={
                    <Button
                      variant="outline"
                      size="icon-sm"
                      aria-label={labels.back}
                      disabled={!props.canBack}
                      onClick={props.onBack}
                    />
                  }
                >
                  <ArrowLeft className="size-3.5 rtl:rotate-180" aria-hidden />
                </TooltipTrigger>
                <TooltipPopup>{labels.back}</TooltipPopup>
              </Tooltip>
              <GroupSeparator />
              <Tooltip>
                <TooltipTrigger
                  render={
                    <Button
                      variant="outline"
                      size="icon-sm"
                      aria-label={labels.forward}
                      disabled={!props.canForward}
                      onClick={props.onForward}
                    />
                  }
                >
                  <ArrowRight className="size-3.5 rtl:rotate-180" aria-hidden />
                </TooltipTrigger>
                <TooltipPopup>{labels.forward}</TooltipPopup>
              </Tooltip>
            </Group>
            <Separator orientation="vertical" className="h-4 self-center" aria-hidden />
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    variant="outline"
                    size="icon-sm"
                    aria-label={labels.refresh}
                    aria-busy={refreshPending}
                    disabled={refreshPending}
                    onClick={() => void refresh().catch(() => undefined)}
                  />
                }
              >
                {refreshPending ? (
                  <Spinner aria-hidden className="size-3.5" />
                ) : (
                  <RefreshCw aria-hidden className="size-3.5" />
                )}
              </TooltipTrigger>
              <TooltipPopup>{labels.refresh}</TooltipPopup>
            </Tooltip>
          </div>
          <ExplorerAddress key={folderId ?? "root"} props={props} crumbs={crumbs} />
          <ExplorerActions
            props={props}
            onNewFolder={() => setNewFolderOpen(!newFolderOpen)}
            newFolderAnchor={newFolderAnchor}
            onToggleMaximized={toggleExplorerMaximized}
          />
        </CardHeader>
        <CardPanel className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden p-0 md:flex-row">
          <aside
            aria-label={labels.folders}
            className={`flex max-h-[42%] min-h-0 min-w-0 shrink-0 overflow-hidden bg-background motion-safe:transition-[width] motion-safe:duration-200 md:max-h-none md:flex-col ${asideCollapsed ? "h-9 flex-row md:h-auto md:w-11" : "flex-col md:w-56"}`}
            data-slot="library-folder-tree"
          >
            <ScrollArea
              className={`h-auto min-h-0 flex-1 ${asideCollapsed ? "w-auto px-1 py-1 [&_[data-slot=scroll-area-viewport]>div]:flex [&_[data-slot=scroll-area-viewport]>div]:items-center md:w-full md:[&_[data-slot=scroll-area-viewport]>div]:flex-col" : "w-full px-2 pb-2"}`}
              scrollFade
              overscrollContain
            >
              {props.perspectives}
              <ExplorerSidebarGroup id="folders" label={labels.folders}>
                {/* biome-ignore lint/a11y/noNoninteractiveElementToInteractiveRole: WAI-ARIA tree uses a nested list structure. */}
                <ul ref={treeRef} role="tree" aria-label={labels.folders}>
                  {renderNode(root)}
                </ul>
              </ExplorerSidebarGroup>
              {props.tagPerspectives}
            </ScrollArea>
            <div
              className={`flex shrink-0 items-center px-1 py-1 ${asideCollapsed ? "justify-center" : "justify-end"}`}
            >
              <Tooltip>
                <TooltipTrigger
                  render={
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={asideCollapsed ? labels.expandAside : labels.collapseAside}
                      aria-expanded={!asideCollapsed}
                      onClick={() => setAsideCollapsed(!asideCollapsed)}
                    />
                  }
                >
                  {asideCollapsed ? (
                    <PanelLeftOpen className="size-3.5" aria-hidden />
                  ) : (
                    <PanelLeftClose className="size-3.5" aria-hidden />
                  )}
                </TooltipTrigger>
                <TooltipPopup>
                  {asideCollapsed ? labels.expandAside : labels.collapseAside}
                </TooltipPopup>
              </Tooltip>
            </div>
          </aside>
          <Separator className="md:hidden" orientation="horizontal" aria-hidden />
          <Separator className="hidden md:block" orientation="vertical" aria-hidden />
          <section
            aria-label={labels.content}
            className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-sidebar"
            data-slot="library-explorer-main"
          >
            {props.content}
          </section>
        </CardPanel>
        {props.renderCreateFolder?.({
          anchor: newFolderAnchor,
          open: newFolderOpen && props.canCreateFolder,
          onOpenChange: setNewFolderOpen,
        })}
      </Card>
    </>
  );
}
