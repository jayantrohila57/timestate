import type { ExplorerViewProps } from "./types.js";

import { ScrollArea } from "@timestate/packages-ui/components/scroll-area";

import {
  ExplorerItemButton,
  ExplorerItemCount,
  ExplorerItemIcon,
  ExplorerLoadMore,
  ExplorerViewState,
  tabStopId,
} from "./shared.js";

export function ExplorerIconsView(props: ExplorerViewProps) {
  const { items, selectedId, onSelect, onOpen, labels } = props;
  const tabStop = tabStopId(items, selectedId);
  return (
    <div data-slot="explorer-icons-view" className="flex min-h-0 min-w-0 flex-1 flex-col">
      <ExplorerViewState {...props}>
        <ScrollArea className="min-h-0 flex-1" scrollFade>
          <fieldset
            aria-label={labels.items}
            data-explorer-collection=""
            className="min-w-0 grid grid-cols-[repeat(auto-fill,minmax(min(100%,6.5rem),1fr))] gap-3 p-3"
          >
            {items.map((item) => (
              <ExplorerItemButton
                key={item.id}
                item={item}
                selected={selectedId === item.id}
                tabStop={tabStop === item.id}
                mode="grid"
                onSelect={onSelect}
                onOpen={onOpen}
                labels={labels}
                className="min-h-28 flex-col items-center justify-start gap-1.5 whitespace-normal p-2"
              >
                <ExplorerItemIcon item={item} size="lg" />
                <span className="flex w-full min-w-0 flex-col items-center gap-px">
                  <span className="w-full truncate text-center [font-size:var(--explorer-title-size,10px)] [line-height:var(--explorer-title-line-height,12px)] [font-weight:var(--explorer-title-weight,400)] underline-offset-2 group-hover/item:underline group-focus-visible/item:underline">
                    {item.name}
                  </span>
                  <ExplorerItemCount
                    item={item}
                    labels={labels}
                    className="max-w-full shrink-0 text-xs leading-4"
                  />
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
