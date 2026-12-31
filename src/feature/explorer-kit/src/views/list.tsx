import type { ExplorerViewProps } from "./types.js";

import { ScrollArea } from "@timestate/packages-ui/components/scroll-area";
import { Separator } from "@timestate/packages-ui/components/separator";

import {
  ExplorerItemButton,
  ExplorerItemCount,
  ExplorerItemIcon,
  ExplorerLoadMore,
  ExplorerViewState,
  formatExplorerDate,
  formatExplorerSize,
  tabStopId,
} from "./shared.js";

const columns =
  "grid grid-cols-[minmax(0,1fr)_minmax(0,5rem)] items-center gap-2 sm:grid-cols-[minmax(0,1fr)_6rem_7rem_9rem]";

export function ExplorerListView(props: ExplorerViewProps) {
  const { items, selectedId, onSelect, onOpen, labels, locale } = props;
  const tabStop = tabStopId(items, selectedId);
  return (
    <div data-slot="explorer-list-view" className="flex min-h-0 min-w-0 flex-1 flex-col">
      <ExplorerViewState {...props}>
        <div className={`${columns} shrink-0 px-3 py-2 text-xs text-muted-foreground`}>
          <span>{labels.name}</span>
          <span className="truncate">{labels.kind}</span>
          <span className="hidden truncate sm:block">{labels.sizeOrItems}</span>
          <span className="hidden truncate sm:block">{labels.updated}</span>
        </div>
        <Separator aria-hidden="true" />
        <ScrollArea className="min-h-0 flex-1" scrollFade>
          <fieldset
            aria-label={labels.items}
            data-explorer-collection=""
            className="min-w-0 px-1 py-1"
          >
            {items.map((item) => (
              <ExplorerItemButton
                key={item.id}
                item={item}
                selected={selectedId === item.id}
                tabStop={tabStop === item.id}
                mode="list"
                onSelect={onSelect}
                onOpen={onOpen}
                labels={labels}
                className={`${columns} h-10 w-full px-2 text-sm font-normal sm:h-9`}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <ExplorerItemIcon item={item} size="mini" />
                  <span className="min-w-0 truncate [font-size:var(--explorer-title-size,10px)] [line-height:var(--explorer-title-line-height,12px)] [font-weight:var(--explorer-title-weight,400)] underline-offset-2 group-hover/item:underline group-focus-visible/item:underline">
                    {item.name}
                  </span>
                </span>
                <span className="truncate text-muted-foreground">{labels[item.kind]}</span>
                <span className="hidden truncate text-muted-foreground sm:block">
                  {item.kind === "folder" ? (
                    <ExplorerItemCount item={item} labels={labels} />
                  ) : (
                    formatExplorerSize(item.sizeBytes, locale)
                  )}
                </span>
                <span className="hidden truncate text-muted-foreground sm:block">
                  {formatExplorerDate(item.updatedAt, locale)}
                </span>
              </ExplorerItemButton>
            ))}
          </fieldset>
        </ScrollArea>
        <ExplorerLoadMore {...props} />
      </ExplorerViewState>
    </div>
  );
}
