import type { KeyboardEvent, ReactNode } from "react";
import type {
  ExplorerFolderTone,
  ExplorerItem,
  ExplorerViewLabels,
  ExplorerViewProps,
} from "./types.js";

import { Folder } from "lucide-react";

import { deviceDateTimeFormatter, deviceNumberFormatter } from "@timestate/feature-intl";
import { Button } from "@timestate/packages-ui/components/button";
import { Spinner } from "@timestate/packages-ui/components/spinner";

import { ExplorerEmptyState } from "../components/explorer-empty-state.js";
import { ExplorerFileIcon, type ExplorerFileIconProps } from "../components/explorer-file-icon.js";

type KeyboardMode = "grid" | "list" | "columns";
const itemSelector = "button[data-explorer-item-id]";

function isHorizontal(key: string) {
  return key === "ArrowLeft" || key === "ArrowRight";
}

function shouldNavigate(key: string, mode: KeyboardMode) {
  if (key === "Home" || key === "End") return true;
  if (isHorizontal(key)) return mode !== "list";
  return key === "ArrowUp" || key === "ArrowDown";
}

function spatialTarget(current: HTMLButtonElement, candidates: HTMLButtonElement[], key: string) {
  // Physical coordinates, not DOM index, keep responsive grids and RTL columns navigable.
  const origin = current.getBoundingClientRect();
  const originX = origin.x + origin.width / 2;
  const originY = origin.y + origin.height / 2;
  const horizontal = isHorizontal(key);
  const direction = key === "ArrowRight" || key === "ArrowDown" ? 1 : -1;
  let target: HTMLButtonElement | undefined;
  let bestScore = Number.POSITIVE_INFINITY;
  for (const candidate of candidates) {
    if (candidate === current) continue;
    const bounds = candidate.getBoundingClientRect();
    const dx = bounds.x + bounds.width / 2 - originX;
    const dy = bounds.y + bounds.height / 2 - originY;
    const primary = (horizontal ? dx : dy) * direction;
    if (primary <= 1) continue;
    const secondary = Math.abs(horizontal ? dy : dx);
    const score = primary + secondary * 4;
    if (score < bestScore) {
      bestScore = score;
      target = candidate;
    }
  }
  return target;
}

function movementTarget(
  current: HTMLButtonElement,
  candidates: HTMLButtonElement[],
  key: string,
  mode: KeyboardMode,
) {
  if (key === "Home") return candidates[0];
  if (key === "End") return candidates.at(-1);
  if (mode === "list" || (mode === "columns" && !isHorizontal(key))) {
    const index = candidates.indexOf(current);
    return candidates[index + (key === "ArrowDown" ? 1 : -1)];
  }
  return spatialTarget(current, candidates, key);
}

function moveItem(
  event: KeyboardEvent<HTMLButtonElement>,
  mode: KeyboardMode,
  onSelect: ExplorerViewProps["onSelect"],
) {
  const current = event.currentTarget;
  const collection = current.closest("[data-explorer-collection]");
  if (!(collection && shouldNavigate(event.key, mode))) return;
  const scope =
    mode === "columns" && isHorizontal(event.key)
      ? (collection.closest("[data-explorer-columns]") ?? collection)
      : collection;
  const candidates = [...scope.querySelectorAll<HTMLButtonElement>(itemSelector)].filter(
    (button) => !button.disabled && button.getClientRects().length > 0,
  );
  const target = movementTarget(current, candidates, event.key, mode);
  event.preventDefault();
  const targetId = target?.getAttribute("data-explorer-item-id");
  if (target && targetId) {
    onSelect(targetId);
    target.focus();
  }
}

const folderTones: Record<ExplorerFolderTone, string> = {
  neutral: "text-slate-500 dark:text-slate-400",
  blue: "text-blue-500 dark:text-blue-400",
  violet: "text-violet-500 dark:text-violet-400",
  amber: "text-amber-500 dark:text-amber-400",
  emerald: "text-emerald-500 dark:text-emerald-400",
  sky: "text-sky-500 dark:text-sky-400",
  teal: "text-teal-500 dark:text-teal-400",
};

const folderPixels = { mini: 18, xs: 24, sm: 32, default: 40, lg: 48, xl: 56 } as const;

const folderSizes = {
  mini: "size-[18px]",
  xs: "size-6",
  sm: "size-8",
  default: "size-10",
  lg: "size-12",
  xl: "size-14",
} as const;

export function ExplorerItemIcon({
  item,
  size = "mini",
}: {
  item: ExplorerItem;
  size?: ExplorerFileIconProps["size"];
}) {
  const preset = size ?? "mini";
  const folderSize = folderSizes[preset];
  const tone = folderTones[item.folderTone ?? "neutral"];
  const icon =
    item.kind === "folder" ? (
      <span className={`relative inline-grid shrink-0 place-items-center ${folderSize}`}>
        <Folder
          className={`size-full fill-current ${preset === "lg" ? "drop-shadow-[0_1px_1px_rgba(0,0,0,0.14)] dark:drop-shadow-[0_1px_1px_rgba(0,0,0,0.28)]" : ""} ${tone}`}
          size={folderPixels[preset]}
          absoluteStrokeWidth
          strokeWidth={1.2}
        />
      </span>
    ) : (
      <ExplorerFileIcon kind="file" name={item.name} mimeType={item.mimeType} size={size} />
    );
  return (
    <span aria-hidden="true" className="grid shrink-0 place-items-center [&_svg]:m-0">
      {item.icon ?? icon}
    </span>
  );
}

export function ExplorerItemCount({
  item,
  labels,
  className = "",
}: {
  item: ExplorerItem;
  labels: ExplorerViewLabels;
  className?: string;
}) {
  return (
    <span className={`truncate text-muted-foreground ${className}`}>
      {item.kind === "folder" && item.childItemCount !== undefined
        ? labels.formatItemCount(item.childItemCount)
        : ""}
    </span>
  );
}

export function ExplorerItemButton({
  item,
  selected,
  tabStop,
  mode,
  onSelect,
  onOpen,
  labels,
  children,
  className,
}: {
  item: ExplorerItem;
  selected: boolean;
  tabStop: boolean;
  mode: KeyboardMode;
  onSelect: ExplorerViewProps["onSelect"];
  onOpen: ExplorerViewProps["onOpen"];
  labels: ExplorerViewLabels;
  children: ReactNode;
  className: string;
}) {
  return (
    <Button
      variant="ghost"
      className={`group/item min-w-0 justify-start rounded-md border-transparent text-start data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground ${className}`}
      data-slot="explorer-item"
      data-explorer-item-id={item.id}
      data-selected={selected}
      aria-current={selected || undefined}
      aria-label={`${item.name}, ${labels[item.kind]}`}
      title={item.name}
      tabIndex={tabStop ? 0 : -1}
      onClick={() => onOpen(item)}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          if (!event.repeat) {
            onOpen(item);
          }
        } else {
          moveItem(event, mode, onSelect);
        }
      }}
    >
      {children}
    </Button>
  );
}

export function tabStopId(items: readonly ExplorerItem[], selectedId?: string | null) {
  return items.some((item) => item.id === selectedId) ? selectedId : items[0]?.id;
}

function stateContent(
  status: ExplorerViewProps["status"],
  labels: ExplorerViewLabels,
  onRetry?: () => void,
) {
  if (status === "loading") {
    return (
      <div className="flex items-center gap-2" role="status" aria-live="polite">
        <Spinner aria-hidden="true" className="size-4 motion-reduce:animate-none" />
        {labels.loading}
      </div>
    );
  }
  if (status === "error")
    return (
      <ExplorerEmptyState
        kind="error"
        title={labels.error}
        action={onRetry ? { label: labels.retry, run: onRetry } : undefined}
      />
    );
  return (
    <ExplorerEmptyState
      kind={labels.emptyKind}
      title={labels.empty}
      description={labels.emptyDescription}
    />
  );
}

export function ExplorerViewState({
  items,
  status,
  onRetry,
  labels,
  children,
  hasMore,
}: Pick<ExplorerViewProps, "items" | "status" | "onRetry" | "labels" | "hasMore"> & {
  children: ReactNode;
}) {
  if (status === "ready" && (items.length > 0 || hasMore)) return children;
  return (
    <div className="grid min-h-24 flex-1 place-items-center px-3 py-4 text-sm text-muted-foreground">
      {stateContent(status, labels, onRetry)}
    </div>
  );
}

export function ExplorerLoadMore({
  hasMore,
  onLoadMore,
  loadingMore,
  labels,
}: Pick<ExplorerViewProps, "hasMore" | "onLoadMore" | "loadingMore" | "labels">) {
  if (!(hasMore && onLoadMore && labels.loadMore)) return null;
  return (
    <div className="flex shrink-0 justify-center border-t p-2">
      <Button variant="outline" size="sm" onClick={onLoadMore} loading={Boolean(loadingMore)}>
        {labels.loadMore}
      </Button>
    </div>
  );
}

export function formatExplorerSize(value: string | null | undefined, locale?: string) {
  if (!(value && /^\d+$/.test(value))) return "";
  try {
    return deviceNumberFormatter(locale, {
      style: "unit",
      unit: "byte",
      unitDisplay: "short",
    }).format(BigInt(value));
  } catch {
    return value;
  }
}

export function formatExplorerDate(value: string | null | undefined, locale?: string) {
  if (!value) return "";
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "";
  try {
    return deviceDateTimeFormatter(locale, { dateStyle: "medium" }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}
