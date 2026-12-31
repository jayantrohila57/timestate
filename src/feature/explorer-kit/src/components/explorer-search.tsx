import { File, Folder, Search, X } from "lucide-react";

import { ComboboxSearchField } from "@timestate/feature-field-kit";
import { Button } from "@timestate/packages-ui/components/button";
import {
  Combobox,
  ComboboxGroup,
  ComboboxGroupLabel,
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
    <div className="relative min-w-28 max-w-64 flex-1 basis-40">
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
        <ComboboxSearchField
          label={labels.search}
          hideLabel
          size="sm"
          showTrigger={false}
          showClear={false}
          startAddon={<Search className="size-4" />}
          aria-label={labels.search}
          placeholder={labels.search}
          maxLength={200}
          controlClassName="!w-full h-7 sm:h-7 [&_input]:h-[26px] sm:[&_input]:h-[26px] [&_input]:w-full [&_input]:min-w-0 [&_input]:!ps-8 [&_input]:!pe-8 [&_input]:!text-sm"
        />
        {draft && (
          <Button
            variant="ghost"
            size="icon-xs"
            className="absolute end-0.5 top-1/2 z-10 size-6 min-w-0 -translate-y-1/2 sm:size-6"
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
                    <ComboboxGroupLabel className="py-1 text-xs">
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
                            <span className="block truncate text-sm">{item.name}</span>
                            <span className="block truncate text-xs text-muted-foreground">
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
