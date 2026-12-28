import { File, Folder, Search, X } from "lucide-react";

import { Button } from "@timestate/packages-ui/components/button";
import {
  Combobox,
  ComboboxGroup,
  ComboboxGroupLabel,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxPopup,
} from "@timestate/packages-ui/components/combobox";

import { useExplorerStore } from "../store/index.js";
import { ExplorerEmptyState } from "./explorer-empty-state.js";

export type ExplorerSearchItem = {
  id: string;
  kind: "folder" | "file";
  name: string;
  subtitle: string;
};
export type ExplorerSearchProps = {
  items: readonly ExplorerSearchItem[];
  status: "idle" | "loading" | "error" | "ready";
  labels: {
    search: string;
    clear: string;
    folders: string;
    files: string;
    loading: string;
    error: string;
    empty: string;
  };
  onSelect: (item: ExplorerSearchItem) => void;
};

export function ExplorerSearch({ items, status, labels, onSelect }: ExplorerSearchProps) {
  const draft = useExplorerStore((state) => state.searchDraft) ?? "";
  const open = useExplorerStore((state) => state.searchOpen);
  const actions = useExplorerStore((state) => state.actions);
  return (
    <div className="relative w-16 min-w-0 shrink-0 sm:w-[clamp(96px,calc(100vw-810px),256px)]">
      <Combobox<ExplorerSearchItem>
        modal={false}
        items={items}
        filter={null}
        inputValue={draft}
        value={null}
        itemToStringLabel={(item) => item.name}
        isItemEqualToValue={(item, value) => item.id === value.id && item.kind === value.kind}
        open={open && Boolean(draft.trim())}
        onOpenChange={(value) => actions.setSearchOpen(value)}
        onInputValueChange={(value) => {
          actions.setSearchDraft(value);
          actions.setSearchOpen(Boolean(value.trim()));
        }}
        onValueChange={(item) => {
          if (item) {
            onSelect(item);
            actions.setSearchDraft("");
            actions.setSearchOpen(false);
          }
        }}
      >
        <ComboboxInput
          size="sm"
          showTrigger={false}
          showClear={false}
          startAddon={<Search className="size-3.5" />}
          aria-label={labels.search}
          placeholder={labels.search}
          maxLength={200}
          className="!w-full h-6 [&_input]:w-full [&_input]:h-5.5 [&_input]:min-w-0 [&_input]:!ps-6 [&_input]:!pe-6 [&_input]:!text-[11px] [&_input]:!leading-3"
        />
        {draft && (
          <Button
            variant="ghost"
            size="icon-xs"
            className="absolute end-0.5 top-0.5 z-10 size-5 min-w-0"
            aria-label={labels.clear}
            onClick={() => {
              actions.setSearchDraft("");
              actions.setSearchOpen(false);
            }}
          >
            <X className="size-3" />
          </Button>
        )}
        <ComboboxPopup align="end" className="w-72 max-w-(--available-width)">
          <ComboboxList>
            {status !== "ready" || items.length === 0 ? (
              status === "loading" ? (
                <div role="status" className="px-3 py-2 text-xs text-muted-foreground">
                  {labels.loading}
                </div>
              ) : (
                <ExplorerEmptyState
                  kind={status === "error" ? "error" : "search"}
                  title={status === "error" ? labels.error : labels.empty}
                />
              )
            ) : (
              (["folder", "file"] as const).map((kind) => {
                const matches = items.filter((item) => item.kind === kind);
                if (!matches.length) return null;
                const Icon = kind === "folder" ? Folder : File;
                return (
                  <ComboboxGroup key={kind}>
                    <ComboboxGroupLabel className="py-1 text-[10px]">
                      {kind === "folder" ? labels.folders : labels.files}
                    </ComboboxGroupLabel>
                    {matches.map((item) => (
                      <ComboboxItem
                        key={item.id}
                        value={item}
                        className="block min-h-8 px-2 py-1 [&>[data-slot=combobox-item-indicator]]:hidden [&>span:first-child]:hidden"
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <Icon aria-hidden className="size-3.5 shrink-0" />
                          <span className="min-w-0">
                            <span className="block truncate text-[10px] leading-3">
                              {item.name}
                            </span>
                            <span className="block truncate text-[9px] leading-3 text-muted-foreground">
                              {item.subtitle}
                            </span>
                          </span>
                        </span>
                      </ComboboxItem>
                    ))}
                  </ComboboxGroup>
                );
              })
            )}
          </ComboboxList>
        </ComboboxPopup>
      </Combobox>
    </div>
  );
}
