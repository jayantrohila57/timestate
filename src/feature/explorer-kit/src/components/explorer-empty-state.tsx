import { Button } from "@timestate/packages-ui/components/button";
import { Card } from "@timestate/packages-ui/components/card";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@timestate/packages-ui/components/empty";

export type ExplorerEmptyKind =
  | "folder"
  | "search"
  | "tags"
  | "products"
  | "activities"
  | "bin"
  | "error";

function Illustration({ kind }: { kind: ExplorerEmptyKind }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 76 48"
      className="h-12 w-[76px] text-muted-foreground"
      fill="none"
      stroke="currentColor"
      strokeWidth="1"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M7 39H69M13 10H21M17 6V14M65 15V21M62 18H68" opacity=".35" />
      {kind === "search" ? (
        <>
          <rect x="17" y="12" width="31" height="22" rx="3" />
          <path d="M22 19h21M22 24h14" opacity=".5" />
          <circle cx="48" cy="26" r="9" fill="var(--background)" />
          <path d="m55 33 7 7" />
        </>
      ) : kind === "tags" ? (
        <>
          <path d="m22 13 17 0 17 17-13 13-21-21z" />
          <circle cx="29" cy="19" r="2.5" />
          <path d="m35 9 10 0 17 16" opacity=".5" />
        </>
      ) : kind === "activities" ? (
        <>
          <circle cx="38" cy="24" r="17" />
          <path d="M38 14v11l8 4M24 37l-4 4M55 37l4 4" />
        </>
      ) : kind === "bin" ? (
        <path d="M23 15h30M27 15l2 24h18l2-24M32 15v-5h12v5M35 20v14M41 20v14" />
      ) : kind === "products" ? (
        <>
          <path d="m38 7 23 12v17L38 46 15 36V19zM15 19l23 12 23-12M38 31v15M27 13l23 12" />
        </>
      ) : (
        <>
          <path d="M13 18v-5q0-3 3-3h17l5 6h22q3 0 3 3v17q0 3-3 3H16q-3 0-3-3z" />
          <path d="M13 21h50" opacity=".5" />
          {kind === "error" && (
            <>
              <circle cx="38" cy="28" r="7" fill="var(--background)" />
              <path d="M38 24v4M38 31h.01" />
            </>
          )}
        </>
      )}
    </svg>
  );
}

export function ExplorerEmptyState({
  kind = "folder",
  title,
  description,
  compact = false,
  action,
}: {
  kind?: ExplorerEmptyKind | undefined;
  title: string;
  description?: string | undefined;
  compact?: boolean;
  action?: { label: string; run: () => void } | undefined;
}) {
  const content = (
    <Empty
      role={kind === "error" ? "alert" : "status"}
      className={compact ? "gap-1 px-1 py-2" : "gap-2 px-4 py-5 md:py-5"}
    >
      <EmptyHeader className="gap-1">
        {!compact && (
          <EmptyMedia className="mb-1">
            <Illustration kind={kind} />
          </EmptyMedia>
        )}
        <EmptyTitle
          className={
            compact ? "text-[10px] font-medium leading-3" : "text-xs font-medium leading-4"
          }
        >
          {title}
        </EmptyTitle>
        {description && (
          <EmptyDescription className="mt-0! text-[10px] leading-3">{description}</EmptyDescription>
        )}
      </EmptyHeader>
      {action && (
        <Button variant="outline" size="xs" onClick={action.run}>
          {action.label}
        </Button>
      )}
    </Empty>
  );
  return kind === "error" ? (
    <Card className="w-full max-w-64 shadow-none before:hidden">{content}</Card>
  ) : (
    content
  );
}
