import type { ReactNode } from "react";
import type { ExplorerEmptyKind } from "../components/explorer-empty-state.js";

export type ExplorerFolderTone =
  | "neutral"
  | "blue"
  | "violet"
  | "amber"
  | "emerald"
  | "sky"
  | "teal";

export type ExplorerItem = {
  id: string;
  name: string;
  kind: "folder" | "file";
  mimeType?: string | null | undefined;
  sizeBytes?: string | null | undefined;
  createdAt?: string | null | undefined;
  updatedAt?: string | null | undefined;
  icon?: ReactNode;
  folderTone?: ExplorerFolderTone;
  childItemCount?: number | undefined;
};

export type ExplorerViewStatus = "loading" | "error" | "ready";

export type ExplorerViewLabels = {
  loading: string;
  error: string;
  retry: string;
  empty: string;
  emptyKind?: ExplorerEmptyKind | undefined;
  emptyDescription?: string | undefined;
  folder: string;
  file: string;
  name: string;
  kind: string;
  size: string;
  sizeOrItems: string;
  formatItemCount: (count: number) => string;
  updated: string;
  items: string;
  columns: string;
  loadMore?: string | undefined;
};

export type ExplorerViewProps = {
  items: readonly ExplorerItem[];
  selectedId?: string | null | undefined;
  onSelect: (id: string) => void;
  onOpen: (item: ExplorerItem) => void;
  status: ExplorerViewStatus;
  onRetry?: (() => void) | undefined;
  hasMore?: boolean | undefined;
  loadingMore?: boolean | undefined;
  onLoadMore?: (() => void) | undefined;
  labels: ExplorerViewLabels;
  locale?: string | undefined;
};

export type ExplorerColumn = {
  id: string;
  label: string;
  items: readonly ExplorerItem[];
  selectedId?: string | null | undefined;
  status?: ExplorerViewStatus | undefined;
  onRetry?: (() => void) | undefined;
  hasMore?: boolean | undefined;
  loadingMore?: boolean | undefined;
  onLoadMore?: (() => void) | undefined;
};

export type ExplorerColumnsViewProps = ExplorerViewProps & {
  columns?: readonly ExplorerColumn[] | undefined;
};
