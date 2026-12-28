import { Folder, Layers, Package, Tag, Trash2 } from "lucide-react";

import { Button } from "@timestate/packages-ui/components/button";

import {
  ExplorerSidebarGroup,
  explorerSidebarMutedClass as mutedClass,
  explorerSidebarRowClass as rowClass,
  explorerSidebarSelectedClass as selectedClass,
  explorerSidebarTitleClass as titleClass,
} from "./explorer-sidebar-group.js";

export const explorerPerspectives = ["domains", "categories", "products", "bin"] as const;
export type ExplorerPerspective = (typeof explorerPerspectives)[number];

const perspectiveIcons = {
  domains: Folder,
  categories: Layers,
  products: Package,
  bin: Trash2,
} as const;
export function ExplorerPerspectives({
  value,
  onChange,
  labels,
}: {
  value: ExplorerPerspective | undefined;
  onChange: (value: ExplorerPerspective) => void;
  labels: Record<ExplorerPerspective, string> & { perspectives: string };
}) {
  return (
    <ExplorerSidebarGroup id="views" label={labels.perspectives}>
      {explorerPerspectives.map((entry) => {
        const Icon = perspectiveIcons[entry];
        return (
          <Button
            key={entry}
            variant="ghost"
            size="sm"
            aria-pressed={value === entry}
            className={`${rowClass} ${value === entry ? selectedClass : mutedClass}`}
            onClick={() => onChange(entry)}
          >
            <Icon aria-hidden className="size-3.5 shrink-0" />
            <span className={`truncate ${titleClass}`}>{labels[entry]}</span>
          </Button>
        );
      })}
    </ExplorerSidebarGroup>
  );
}

export function ExplorerTagPerspectives({
  tags,
  selectedTagId,
  status,
  onSelectTag,
  onRetry,
  labels,
}: {
  tags: readonly { id: string; name: string }[];
  selectedTagId?: string | undefined;
  status: "loading" | "error" | "ready";
  onSelectTag: (id: string) => void;
  onRetry: () => void;
  labels: { tags: string; noTags: string; loading: string; error: string; retry: string };
}) {
  return (
    <ExplorerSidebarGroup id="tags" label={labels.tags}>
      {status === "loading" && (
        <p role="status" className={`flex items-center ${rowClass} ${mutedClass}`}>
          {labels.loading}
        </p>
      )}
      {status === "error" && (
        <div className={`flex items-center ${rowClass} ${mutedClass}`}>
          {labels.error}
          <Button variant="ghost" size="xs" onClick={onRetry}>
            {labels.retry}
          </Button>
        </div>
      )}
      {status === "ready" && tags.length === 0 && (
        <div className={`flex items-center ${rowClass} text-muted-foreground`}>
          <Tag aria-hidden className="size-3.5 shrink-0" />
          <span className={`truncate ${titleClass}`}>{labels.noTags}</span>
        </div>
      )}
      {status === "ready" &&
        tags.map((tag) => (
          <Button
            key={tag.id}
            variant="ghost"
            size="sm"
            aria-pressed={selectedTagId === tag.id}
            className={`${rowClass} ${selectedTagId === tag.id ? selectedClass : mutedClass}`}
            onClick={() => onSelectTag(tag.id)}
          >
            <Tag aria-hidden className="size-3.5 shrink-0" />
            <span className={`truncate ${titleClass}`}>{tag.name}</span>
          </Button>
        ))}
    </ExplorerSidebarGroup>
  );
}
