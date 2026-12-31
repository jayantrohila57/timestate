import type { ExplorerColumnsViewProps } from "./types.js";

import { ChevronRightIcon } from "lucide-react";

import { ScrollArea } from "@timestate/packages-ui/components/scroll-area";

import {
  ExplorerItemButton,
  ExplorerItemCount,
  ExplorerItemIcon,
  ExplorerLoadMore,
  ExplorerViewState,
  tabStopId,
} from "./shared.js";

export function ExplorerColumnsView(props: ExplorerColumnsViewProps) {
  const {
    items,
    selectedId,
    status,
    onRetry,
    labels,
    onSelect,
    onOpen,
    hasMore,
    loadingMore,
    onLoadMore,
  } = props;
  const columns = props.columns?.length
    ? props.columns
    : [
        {
          id: "current",
          label: labels.items,
          items,
          selectedId,
          status,
          onRetry,
          hasMore,
          loadingMore,
          onLoadMore,
        },
      ];
  return (
    <ScrollArea
      data-slot="explorer-columns-view"
      className="min-h-0 min-w-0 flex-1"
      fill
      clampContentMinWidth={false}
      scrollFade
    >
      <fieldset
        className="flex h-full min-w-max"
        data-explorer-columns=""
        aria-label={labels.columns}
      >
        {columns.map((column) => {
          const columnSelected = column.selectedId === undefined ? selectedId : column.selectedId;
          const columnStatus = column.status ?? "ready";
          const tabStop = tabStopId(column.items, columnSelected);
          return (
            <section
              key={column.id}
              aria-label={column.label}
              className="flex min-h-0 w-56 shrink-0 flex-col border-e"
            >
              <div className="min-w-0 shrink-0 truncate border-b px-3 py-2 text-xs font-medium text-muted-foreground">
                {column.label}
              </div>
              <ExplorerViewState
                items={column.items}
                status={columnStatus}
                onRetry={column.onRetry ?? onRetry}
                hasMore={column.hasMore}
                labels={labels}
              >
                <ScrollArea className="min-h-0 flex-1" scrollFade>
                  <fieldset
                    className="min-w-0 p-1"
                    aria-label={column.label}
                    data-explorer-collection=""
                  >
                    {column.items.map((item) => (
                      <ExplorerItemButton
                        key={item.id}
                        item={item}
                        labels={labels}
                        mode="columns"
                        selected={columnSelected === item.id}
                        tabStop={tabStop === item.id}
                        onSelect={onSelect}
                        onOpen={onOpen}
                        className="h-10 w-full gap-2 px-2 text-sm font-normal sm:h-9"
                      >
                        <ExplorerItemIcon item={item} size="mini" />
                        <span className="min-w-0 flex-1 truncate [font-size:var(--explorer-title-size,10px)] [line-height:var(--explorer-title-line-height,12px)] [font-weight:var(--explorer-title-weight,400)] underline-offset-2 group-hover/item:underline group-focus-visible/item:underline">
                          {item.name}
                        </span>
                        {item.kind === "folder" && (
                          <ExplorerItemCount
                            item={item}
                            labels={labels}
                            className="shrink-0 text-xs"
                          />
                        )}
                        {item.kind === "folder" && (
                          <ChevronRightIcon
                            aria-hidden
                            className="size-3.5 text-muted-foreground rtl:rotate-180"
                          />
                        )}
                      </ExplorerItemButton>
                    ))}
                  </fieldset>
                </ScrollArea>
                <ExplorerLoadMore
                  labels={labels}
                  hasMore={column.hasMore}
                  loadingMore={column.loadingMore}
                  onLoadMore={column.onLoadMore}
                />
              </ExplorerViewState>
            </section>
          );
        })}
      </fieldset>
    </ScrollArea>
  );
}
