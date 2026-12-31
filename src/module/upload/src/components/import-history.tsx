import type { z } from "zod";
import type { workflowBatchRecord } from "../workflow/import-workflow.schema.js";

import {
  Ban,
  CheckCircle2,
  ChevronRight,
  CircleAlert,
  CircleX,
  Clock3,
  Files,
  LoaderCircle,
  LockKeyhole,
  TriangleAlert,
} from "lucide-react";

import {
  AiActivityMeta,
  type AiActivityMetaLabels,
} from "@timestate/packages-ui/components/ai-activity-meta";
import { Badge } from "@timestate/packages-ui/components/badge";
import { Button } from "@timestate/packages-ui/components/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@timestate/packages-ui/components/empty";
import { FileStack } from "@timestate/packages-ui/components/file-stack";
import { FileType, getFileType } from "@timestate/packages-ui/components/file-type";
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
  duplicateReused?: string;
  aiActivityLabels?: Partial<AiActivityMetaLabels>;
  aiActivityLocale?: string;
};
const successTone =
  "bg-emerald-500/12 text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-300";
const warningTone = "bg-amber-500/15 text-amber-900 dark:bg-amber-400/15 dark:text-amber-200";
const infoTone = "bg-blue-500/10 text-blue-800 dark:bg-blue-400/15 dark:text-blue-300";
const errorTone = "bg-red-500/10 text-red-800 dark:bg-red-400/15 dark:text-red-300";
const neutralTone = "bg-muted text-muted-foreground";
const statusStyle = {
  completed: { variant: "success", tone: successTone, Icon: CheckCircle2 },
  failed: { variant: "error", tone: errorTone, Icon: CircleX },
  partial: { variant: "warning", tone: warningTone, Icon: TriangleAlert },
  blocked: { variant: "warning", tone: warningTone, Icon: CircleAlert },
  needs_password: { variant: "warning", tone: warningTone, Icon: LockKeyhole },
  running: { variant: "info", tone: infoTone, Icon: LoaderCircle },
  queued: { variant: "info", tone: infoTone, Icon: Clock3 },
  waiting_processing: { variant: "info", tone: infoTone, Icon: Clock3 },
  pending: { variant: "secondary", tone: neutralTone, Icon: Clock3 },
  waiting_upload: { variant: "secondary", tone: neutralTone, Icon: Clock3 },
  canceled: { variant: "secondary", tone: neutralTone, Icon: Ban },
} as const;
function Status({ value, labels }: { value: string; labels: ImportHistoryLabels }) {
  const { variant, Icon, tone } =
    statusStyle[value as keyof typeof statusStyle] ?? statusStyle.pending;
  return (
    <Badge
      variant={variant}
      data-import-status={value}
      className={`h-auto min-h-6 max-w-full gap-1 whitespace-normal px-1.5 py-0.5 text-xs ${tone}`}
    >
      <Icon
        aria-hidden
        className={`size-3.5 ${value === "running" ? "motion-safe:animate-spin" : ""}`}
      />
      {labels.status(value)}
    </Badge>
  );
}
function HistoryFileIcon({ item }: { item?: ImportBatch["items"][number] | undefined }) {
  if (!item) return <Files aria-hidden className="size-8 shrink-0 text-muted-foreground" />;
  const type = getFileType(item.fileName);
  return (
    <FileType
      type={type === "empty" ? getFileType(item.mimeType) : type}
      size="sm"
      variant="light"
      aria-hidden="true"
    />
  );
}
/** Show the first actual items, including repeated formats. Never infer missing types. */
function HistoryBatchIcons({ batch, labels }: { batch: ImportBatch; labels: ImportHistoryLabels }) {
  const shown = batch.items.slice(0, 3);
  const remaining = Math.max(0, batch.total - shown.length);
  return (
    <FileStack.Root label={labels.itemCount(batch.total)} data-slot="history-batch-icons">
      {shown.map((item) => {
        const type = getFileType(item.fileName);
        return (
          <FileStack.Item
            key={item.id}
            type={type === "empty" ? getFileType(item.mimeType) : type}
          />
        );
      })}
      <FileStack.More count={remaining} />
    </FileStack.Root>
  );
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
  showPagination = true,
}: {
  batches: readonly ImportBatch[];
  total: number;
  offset: number;
  limit: number;
  loading: boolean;
  error: boolean;
  labels: ImportHistoryLabels;
  onRetry: () => void;
  onOpen: (id: string, trigger: HTMLButtonElement) => void;
  onPage: (offset: number) => void;
  showPagination?: boolean;
}) {
  if (loading || error || !batches.length)
    return <AsyncState loading={loading} error={error} labels={labels} onRetry={onRetry} />;
  return (
    <div className="min-w-0">
      <ul className="divide-y divide-border">
        {batches.map((batch) => (
          <li key={batch.id}>
            <button
              type="button"
              onClick={(event) => onOpen(batch.id, event.currentTarget)}
              className="group grid w-full min-w-0 grid-cols-[6.5rem_minmax(0,1fr)] items-start gap-x-2.5 gap-y-1 px-3 py-2 text-start hover:bg-accent/60 focus-visible:outline-2 focus-visible:outline-ring sm:grid-cols-[7rem_minmax(0,1fr)_auto_1rem] sm:items-center sm:gap-x-3 sm:py-2"
            >
              <HistoryBatchIcons batch={batch} labels={labels} />
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 break-words text-sm font-medium sm:line-clamp-1">
                  {batch.items[0]?.fileName ?? labels.itemCount(batch.total)}
                </span>
                <span className="block text-xs leading-4 text-muted-foreground">
                  {labels.date(batch.createdAt)} · {labels.itemCount(batch.total)} ·{" "}
                  {labels.finished(batch.finished, batch.total)}
                </span>
              </span>
              <span className="col-start-2 min-w-0 sm:col-start-auto">
                <Status value={batch.status} labels={labels} />
              </span>
              <ChevronRight
                aria-hidden
                className="hidden size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 sm:block rtl:rotate-180"
              />
            </button>
          </li>
        ))}
      </ul>
      {showPagination && (
        <div className="flex items-center justify-end gap-2 px-3 py-2">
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
      )}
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
  embedded = false,
  workflowPending = false,
  filePending = false,
}: {
  batch: ImportBatch | undefined;
  loading: boolean;
  error: boolean;
  labels: ImportHistoryLabels;
  onRetry: () => void;
  onBack: () => void;
  onFile: (fileId: string) => void;
  onShowWorkflow?: ((batchId: string) => void) | undefined;
  embedded?: boolean;
  workflowPending?: boolean;
  filePending?: boolean;
}) {
  if (loading || error || !batch)
    return <AsyncState loading={loading} error={error} labels={labels} onRetry={onRetry} />;
  return (
    <div className="min-w-0 space-y-3">
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        {!embedded && (
          <Button variant="outline" size="sm" className="h-10 sm:h-8" onClick={onBack}>
            {labels.back}
          </Button>
        )}
        <div className="flex min-w-0 flex-1 basis-48 items-center gap-3">
          <HistoryBatchIcons batch={batch} labels={labels} />
          <div className="min-w-0 flex-1">
            <div className="break-words text-sm font-semibold">
              {batch.items[0]?.fileName ?? labels.itemCount(batch.total)}
            </div>
            <div className="text-xs leading-5 text-muted-foreground">
              {labels.date(batch.createdAt)} · {labels.itemCount(batch.total)} ·{" "}
              {labels.finished(batch.finished, batch.total)}
            </div>
          </div>
        </div>
        <Status value={batch.status} labels={labels} />
        {onShowWorkflow && (
          <Button
            variant="outline"
            size="sm"
            className="h-10 sm:h-8"
            loading={workflowPending}
            disabled={filePending}
            onClick={() => onShowWorkflow(batch.id)}
          >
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
      <ul className="overflow-hidden divide-y divide-border rounded-lg border border-border bg-muted/35 dark:bg-muted/20">
        {batch.items.map((item) => (
          <li
            key={item.id}
            className="grid min-w-0 grid-cols-[2rem_minmax(0,1fr)] items-start gap-x-3 gap-y-2 p-3 sm:grid-cols-[2rem_minmax(0,1fr)_auto]"
          >
            <HistoryFileIcon item={item} />
            <div className="min-w-0 space-y-1">
              <span className="block break-words text-sm font-medium" title={item.fileName}>
                {item.fileName}
              </span>
              <span className="block text-xs leading-5 text-muted-foreground">
                {labels.stage(item.stage)} · {labels.bytes(item.receivedBytes, item.totalBytes)}
              </span>
              {(item.category || item.folderName || item.classificationReason) && (
                <span className="block text-xs leading-5 text-muted-foreground">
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
              {item.deduplicated &&
                item.reasonCode !== "DUPLICATE_REUSED" &&
                labels.duplicateReused && (
                  <span className="block text-xs leading-5 text-muted-foreground">
                    {labels.duplicateReused}
                  </span>
                )}
              {item.reasonCode &&
                item.reasonCode !== item.classificationReason &&
                item.reasonCode !== item.organizationReason && (
                  <span className="block text-xs leading-5 text-muted-foreground">
                    {labels.reason(item.reasonCode)}
                  </span>
                )}
              {item.aiUsage?.length ? (
                <AiActivityMeta
                  rows={item.aiUsage}
                  locale={labels.aiActivityLocale}
                  labels={labels.aiActivityLabels}
                />
              ) : null}
            </div>
            <div className="col-start-2 flex min-w-0 flex-wrap items-center gap-2 sm:col-start-auto sm:justify-end">
              <Status value={item.status} labels={labels} />
              {item.fileId && (
                <Button
                  variant="outline"
                  size="sm"
                  className="h-10 sm:h-8"
                  disabled={filePending || workflowPending}
                  onClick={() => item.fileId && onFile(item.fileId)}
                >
                  {labels.openLibraryFile}
                </Button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
