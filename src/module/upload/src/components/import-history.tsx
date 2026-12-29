import type { z } from "zod";
import type { workflowBatchRecord } from "../workflow/import-workflow.schema.js";

import { History } from "lucide-react";

import { Badge } from "@timestate/packages-ui/components/badge";
import { Button } from "@timestate/packages-ui/components/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@timestate/packages-ui/components/empty";
import { Spinner } from "@timestate/packages-ui/components/spinner";

export type ImportBatch = z.infer<typeof workflowBatchRecord>;
export type ImportHistoryLabels = {
  emptyTitle: string;
  emptyDescription: string;
  loading: string;
  error: string;
  retry: string;
  previous: string;
  next: string;
  back: string;
  itemCount: (count: number) => string;
  finished: (count: number, total: number) => string;
  status: (status: string) => string;
  stage: (stage: string) => string;
  date: (date: string) => string;
  bytes: (received: number, total: number) => string;
  reason: (reason: string) => string;
  category?: (category: string) => string;
  openLibraryFile: string;
  viewWorkflow: string;
  resumeProcessing: string;
};
function Status({ value, labels }: { value: string; labels: ImportHistoryLabels }) {
  const variant =
    value === "completed"
      ? "success"
      : value === "failed"
        ? "error"
        : value === "blocked" || value === "needs_password" || value === "partial"
          ? "warning"
          : value === "running" || value === "queued"
            ? "info"
            : "secondary";
  return <Badge variant={variant}>{labels.status(value)}</Badge>;
}
function AsyncState({
  loading,
  error,
  labels,
  onRetry,
}: {
  loading: boolean;
  error: boolean;
  labels: ImportHistoryLabels;
  onRetry: () => void;
}) {
  return (
    <Empty className="min-h-44 py-6 md:py-6">
      <EmptyHeader>
        {loading ? (
          <Spinner aria-label={labels.loading} className="size-5" />
        ) : (
          <>
            <EmptyTitle className="text-sm">{error ? labels.error : labels.emptyTitle}</EmptyTitle>
            {!error && <EmptyDescription>{labels.emptyDescription}</EmptyDescription>}
          </>
        )}
      </EmptyHeader>
      {error && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          {labels.retry}
        </Button>
      )}
    </Empty>
  );
}
export function ImportHistoryList({
  batches,
  total,
  offset,
  limit,
  loading,
  error,
  labels,
  onRetry,
  onOpen,
  onPage,
}: {
  batches: readonly ImportBatch[];
  total: number;
  offset: number;
  limit: number;
  loading: boolean;
  error: boolean;
  labels: ImportHistoryLabels;
  onRetry: () => void;
  onOpen: (id: string) => void;
  onPage: (offset: number) => void;
}) {
  if (loading || error || !batches.length)
    return <AsyncState loading={loading} error={error} labels={labels} onRetry={onRetry} />;
  return (
    <div className="min-w-0 space-y-3 p-3">
      <ul className="divide-y rounded-md border bg-background">
        {batches.map((batch) => (
          <li key={batch.id}>
            <button
              type="button"
              onClick={() => onOpen(batch.id)}
              className="flex w-full min-w-0 items-center gap-3 px-3 py-2 text-start hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-ring"
            >
              <History className="size-4 shrink-0 text-muted-foreground" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-medium">
                  {batch.items[0]?.fileName}
                  {batch.total > 1 ? ` +${batch.total - 1}` : null}
                </span>
                <span className="block truncate text-[0.6875rem] text-muted-foreground">
                  {labels.date(batch.createdAt)} · {labels.itemCount(batch.total)} ·{" "}
                  {labels.finished(batch.finished, batch.total)}
                </span>
              </span>
              <Status value={batch.status} labels={labels} />
            </button>
          </li>
        ))}
      </ul>
      <div className="flex items-center justify-end gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={offset === 0}
          onClick={() => onPage(Math.max(0, offset - limit))}
        >
          {labels.previous}
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={offset + limit >= total}
          onClick={() => onPage(offset + limit)}
        >
          {labels.next}
        </Button>
      </div>
    </div>
  );
}
export function ImportHistoryDetail({
  batch,
  loading,
  error,
  labels,
  onRetry,
  onBack,
  onFile,
  onShowWorkflow,
}: {
  batch: ImportBatch | undefined;
  loading: boolean;
  error: boolean;
  labels: ImportHistoryLabels;
  onRetry: () => void;
  onBack: () => void;
  onFile: (fileId: string) => void;
  onShowWorkflow?: ((batchId: string) => void) | undefined;
}) {
  if (loading || error || !batch)
    return <AsyncState loading={loading} error={error} labels={labels} onRetry={onRetry} />;
  return (
    <div className="min-w-0 space-y-3 p-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" size="sm" onClick={onBack}>
          {labels.back}
        </Button>
        <span className="min-w-0 flex-1 text-xs text-muted-foreground">
          {labels.date(batch.createdAt)} · {labels.finished(batch.finished, batch.total)}
        </span>
        <Status value={batch.status} labels={labels} />
        {onShowWorkflow && (
          <Button variant="outline" size="sm" onClick={() => onShowWorkflow(batch.id)}>
            {batch.items.some((item) =>
              [
                "needs_password",
                "waiting_upload",
                "waiting_processing",
                "failed",
                "blocked",
              ].includes(item.status),
            )
              ? labels.resumeProcessing
              : labels.viewWorkflow}
          </Button>
        )}
      </div>
      <ul className="divide-y rounded-md border bg-background">
        {batch.items.map((item) => (
          <li key={item.id} className="flex min-w-0 flex-wrap items-center gap-3 p-3">
            <span className="min-w-0 flex-1 space-y-1">
              <span className="block truncate text-xs font-medium" title={item.fileName}>
                {item.fileName}
              </span>
              <span className="block text-[0.6875rem] text-muted-foreground">
                {labels.stage(item.stage)} · {labels.bytes(item.receivedBytes, item.totalBytes)}
              </span>
              {(item.category || item.folderName || item.classificationReason) && (
                <span className="block text-[0.6875rem] text-muted-foreground">
                  {[
                    item.category ? (labels.category?.(item.category) ?? item.category) : null,
                    item.folderName,
                    item.classificationReason ? labels.reason(item.classificationReason) : null,
                    item.organizationReason ? labels.reason(item.organizationReason) : null,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              )}
              {item.reasonCode && (
                <span className="block text-[0.6875rem] text-muted-foreground">
                  {labels.reason(item.reasonCode)}
                </span>
              )}
            </span>
            <Status value={item.status} labels={labels} />
            {item.fileId && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => item.fileId && onFile(item.fileId)}
              >
                {labels.openLibraryFile}
              </Button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
