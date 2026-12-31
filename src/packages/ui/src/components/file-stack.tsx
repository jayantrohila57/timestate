import type { ComponentProps } from "react";

import { cn } from "../lib/utils.js";
import { FileType } from "./file-type.js";

/** A semantic group of actual document silhouettes, not a group of circular avatars. */
function FileStackRoot({ label, className, ...props }: ComponentProps<"span"> & { label: string }) {
  return (
    <span
      data-slot="file-stack"
      role="img"
      aria-label={label}
      {...props}
      className={cn("isolate inline-flex w-fit shrink-0 items-center whitespace-nowrap", className)}
    />
  );
}

function FileStackItem({ className, ...props }: ComponentProps<typeof FileType>) {
  return (
    <FileType
      variant="light"
      size="sm"
      {...props}
      aria-hidden="true"
      className={cn("not-first:-ms-2.5", className)}
    />
  );
}

function FileStackMore({
  count,
  className,
  ...props
}: Omit<ComponentProps<"span">, "children"> & { count: number }) {
  if (count <= 0) return null;
  return (
    <span
      data-slot="file-stack-more"
      {...props}
      aria-hidden="true"
      className={cn(
        "ms-1 shrink-0 text-xs font-medium tabular-nums text-muted-foreground first:ms-0",
        className,
      )}
    >
      +{count}
    </span>
  );
}

export const FileStack = { Root: FileStackRoot, Item: FileStackItem, More: FileStackMore } as const;
