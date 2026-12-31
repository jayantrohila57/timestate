import { FileField } from "@timestate/feature-field-kit";

("use client");

import type {
  UploaderBatch,
  UploaderFileInspection,
  UploaderItem,
  UploaderStage,
  UploaderTransfer,
} from "./uploader-queue.types.js";

import {
  ArrowRight,
  ChevronDown,
  Circle,
  CircleAlert,
  CircleCheck,
  CircleX,
  File,
  ListChecks,
  Lock,
  RefreshCw,
  ScanText,
  Trash2,
  Upload,
  UploadCloud,
} from "lucide-react";
import {
  type ComponentProps,
  type FormEvent,
  type ReactNode,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import { InlineTextField } from "@timestate/feature-field-kit";
import { AiActivityMeta } from "@timestate/packages-ui/components/ai-activity-meta";
import { Badge } from "@timestate/packages-ui/components/badge";
import { Button } from "@timestate/packages-ui/components/button";
import { Card } from "@timestate/packages-ui/components/card";
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@timestate/packages-ui/components/collapsible";
import { Spinner } from "@timestate/packages-ui/components/spinner";
import { Tooltip, TooltipPopup, TooltipTrigger } from "@timestate/packages-ui/components/tooltip";
import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceDescription,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@timestate/packages-ui/components/trace";

import { useUploaderKit } from "./uploader.provider.js";
import { UploaderLayout, type UploaderLayoutProps } from "./uploader-layout.js";
import {
  canStartProcessing,
  canViewSummary,
  hasBrowserTransfer,
  isProcessingStarted,
} from "./uploader-queue.controller.js";
import {
  type UploaderQueueLabelOverrides,
  type UploaderQueueLabels,
  uploaderLabels,
} from "./uploader-queue.labels.js";
import {
  useUploaderConversationMotion,
  useUploaderConversationScroll,
} from "./uploader-queue.motion.js";
import { useUploaderQueue } from "./uploader-queue.provider.js";
import { uploaderQueueStatus } from "./uploader-queue.status.js";

export type UploaderFileIconRenderer = (file: { name: string; mimeType?: string }) => ReactNode;
function FileVisual({
  name,
  mimeType,
  renderFileIcon,
}: {
  name: string;
  mimeType?: string | undefined;
  renderFileIcon?: UploaderFileIconRenderer | undefined;
}) {
  return (
    <span
      aria-hidden="true"
      data-uploader-file-icon
      className="flex size-10 shrink-0 items-center justify-center [&_svg]:size-9! [&_img]:size-9!"
    >
      {renderFileIcon?.({ name, ...(mimeType ? { mimeType } : {}) }) ?? (
        <File className="size-9 text-muted-foreground" />
      )}
    </span>
  );
}

const stages: readonly UploaderStage[] = [
  "upload",
  "verifying",
  "metadata",
  "extracting",
  "indexing",
];
type TraceState = "running" | "error" | "pending" | undefined;
function itemTraceState(item: UploaderItem, transfer?: UploaderTransfer): TraceState {
  if (
    transfer?.status === "failed" ||
    item.status === "failed" ||
    item.status === "blocked" ||
    item.status === "canceled"
  )
    return "error";
  if (transfer?.status === "sending" || item.status === "running") return "running";
  if (["waiting_upload", "queued", "needs_password"].includes(item.status)) return "pending";
  return undefined;
}
function stageTraceState(
  stage: UploaderStage,
  item: UploaderItem,
  transfer?: UploaderTransfer,
): TraceState {
  const index = stages.indexOf(stage);
  const current = stages.indexOf(item.stage);
  if (stage === "upload" && item.uploadStatus === "completed") return undefined;
  if (item.status === "completed" || index < current) return undefined;
  if (index > current) return "pending";
  return itemTraceState(item, transfer);
}
function StateIcon({ state, item }: { state: TraceState; item?: UploaderItem }) {
  if (item?.status === "needs_password") return <Lock className="text-amber-600" />;
  if (item?.status === "canceled") return <CircleX className="text-destructive" />;
  if (state === "running") return <Spinner aria-hidden="true" className="size-3.5" />;
  if (state === "error") return <CircleAlert className="text-destructive" />;
  if (state === "pending") return <Circle />;
  return <CircleCheck className="text-emerald-600" />;
}
function TraceStatusBadge({
  status,
  children,
  fileHeader = false,
}: {
  status: string;
  children: ReactNode;
  fileHeader?: boolean;
}) {
  let variant: "error" | "warning" | "success" | "info" | "secondary" = "secondary";
  if (status === "failed" || status === "canceled") variant = "error";
  else if (status === "blocked" || status === "needs_password") variant = "warning";
  else if (status === "completed") variant = "success";
  else if (status === "running" || status === "queued") variant = "info";
  return (
    <Badge
      variant={variant}
      size="sm"
      className={`h-auto min-h-4 max-w-full whitespace-normal break-words px-1.5 py-0.5 text-end leading-tight ${fileHeader ? "text-[0.6875rem]" : "text-[0.625rem]"}`}
    >
      {children}
    </Badge>
  );
}

function DraftPassword({
  id,
  name,
  labels,
}: {
  id: string;
  name: string;
  labels: UploaderQueueLabels;
}) {
  const { starting, setDraftPassword, hasDraftPassword } = useUploaderQueue();
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (starting && input.current) input.current.value = "";
  }, [starting]);
  return (
    <InlineTextField
      label={labels.optionalPassword(name)}
      ref={input}
      type="password"
      autoComplete="new-password"
      maxLength={256}
      aria-label={labels.optionalPassword(name)}
      placeholder={hasDraftPassword(id) ? labels.passwordProvided : labels.optionalPassword(name)}
      disabled={starting}
      onChange={(event) => setDraftPassword(id, event.currentTarget.value)}
      className="mt-1 h-7"
    />
  );
}
function fileTypeLabel(name: string, mimeType?: string) {
  const ext = name.match(/\.([a-z0-9]{1,10})$/i)?.[1];
  if (ext) return ext.toUpperCase();
  if (mimeType === "application/pdf") return "PDF";
  return mimeType || "File";
}
function FileSummary({
  name,
  mimeType,
  size,
  inspection,
  labels,
}: {
  name: string;
  mimeType?: string | undefined;
  size: number;
  inspection?: UploaderFileInspection | "checking" | undefined;
  labels: UploaderQueueLabels;
}) {
  const encryption = isPdf(name, mimeType)
    ? inspection === "checking"
      ? labels.inspecting
      : inspection === "encrypted"
        ? labels.encrypted
        : inspection === "unencrypted"
          ? labels.unencrypted
          : labels.encryptionUnknown
    : null;
  return (
    <span className="flex min-w-0 flex-1 flex-col items-start gap-0.5 text-start">
      <TraceTitle title={name} className="w-full text-[0.8125rem] font-medium text-foreground">
        {name}
      </TraceTitle>
      <span className="flex max-w-full flex-wrap items-center gap-x-1 text-xs text-muted-foreground">
        <span>{labels.formatBytes(size)}</span>
        <span aria-hidden="true">·</span>
        <span className="break-all">{fileTypeLabel(name, mimeType)}</span>
        {encryption && (
          <>
            <span aria-hidden="true">·</span>
            <span>{encryption}</span>
          </>
        )}
      </span>
    </span>
  );
}
function StepLine({
  title,
  state,
  detail,
}: {
  title: string;
  state: TraceState;
  detail?: string | undefined;
}) {
  return (
    <TraceLine {...(state ? { status: state } : {})} className="w-full">
      <TraceIcon>
        <StateIcon state={state} />
      </TraceIcon>
      <TraceTitle>{title}</TraceTitle>
      {detail && (
        <TraceDescription className="ms-auto min-w-24 text-end text-muted-foreground! tabular-nums">
          {detail}
        </TraceDescription>
      )}
    </TraceLine>
  );
}
function isPdf(name: string, mimeType?: string) {
  return mimeType === "application/pdf" || name.toLowerCase().endsWith(".pdf");
}
function FileSelection({
  labels,
  renderFileIcon,
}: {
  labels: UploaderQueueLabels;
  renderFileIcon?: UploaderFileIconRenderer | undefined;
}) {
  const { draft, issues, limits, starting, addFiles, removeFile } = useUploaderQueue();
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  return (
    <div className="grid min-w-0 gap-3">
      <Card
        className="grid min-w-0 gap-3 rounded-md border p-3 ring-0 shadow-none!"
        role="region"
        aria-label={labels.addFiles}
      >
        <FileField
          ref={input}
          label={labels.chooseFiles}
          multiple
          accept={limits.accept}
          aria-label={labels.chooseFiles}
          className="sr-only"
          tabIndex={-1}
          disabled={starting}
          onChange={(event) => {
            if (event.currentTarget.files) addFiles(event.currentTarget.files);
            event.currentTarget.value = "";
          }}
        />
        <Button
          type="button"
          variant="outline"
          disabled={starting}
          className={`flex h-auto min-h-36 w-full flex-col items-center justify-center gap-2 whitespace-normal rounded-md border-dashed p-3 text-center ${dragging ? "border-primary bg-accent" : ""}`}
          onClick={() => input.current?.click()}
          onDragOver={(event) => {
            event.preventDefault();
            if (!starting) setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            if (!starting) addFiles(event.dataTransfer.files);
          }}
        >
          <span className="flex size-8 items-center justify-center rounded-md bg-muted">
            <Upload aria-hidden="true" className="size-5" />
          </span>
          <span className="text-[0.8125rem] font-medium">{labels.dropFiles}</span>
          <span className="text-xs text-muted-foreground">
            {labels.fileLimits(limits.maxFiles, labels.formatBytes(limits.maxBytesPerFile))}
          </span>
        </Button>
      </Card>
      {draft.length > 0 && (
        <div className="grid gap-1">
          <h3 className="text-xs font-medium">
            {labels.selectedFiles} ({draft.length})
          </h3>
          <ul className="grid min-w-0 gap-2">
            {draft.map((entry) => (
              <li key={entry.id} className="min-w-0">
                <Card
                  data-uploader-motion-key={`draft:${entry.id}`}
                  className="grid min-w-0 gap-2 rounded-md border p-2 ring-0 shadow-xs"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <FileVisual
                      name={entry.file.name}
                      mimeType={entry.file.type}
                      renderFileIcon={renderFileIcon}
                    />
                    <div className="min-w-0 flex-1">
                      <FileSummary
                        name={entry.file.name}
                        mimeType={entry.file.type}
                        size={entry.file.size}
                        inspection={entry.inspection}
                        labels={labels}
                      />
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      className="size-6 p-0 text-destructive hover:text-destructive [&_svg]:size-3.5"
                      aria-label={labels.removeFile(entry.file.name)}
                      title={labels.removeFile(entry.file.name)}
                      disabled={starting}
                      onClick={() => removeFile(entry.id)}
                    >
                      <Trash2 aria-hidden="true" className="size-3.5" />
                    </Button>
                  </div>
                  {entry.inspection === "encrypted" && (
                    <div className="ps-1">
                      <DraftPassword id={entry.id} name={entry.file.name} labels={labels} />
                    </div>
                  )}
                </Card>
              </li>
            ))}
          </ul>
        </div>
      )}
      {issues.length > 0 && (
        <ul role="alert" className="grid gap-1 text-xs text-destructive">
          {issues.map((issue) => (
            <li key={issue.id}>
              {issue.name}: {labels.issue[issue.code]}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
function PasswordPrompt({
  batchId,
  item,
  labels,
  onDefer,
}: {
  batchId: string;
  item: UploaderItem;
  labels: UploaderQueueLabels;
  onDefer: () => void;
}) {
  const { submitPassword, pending } = useUploaderQueue();
  const { visibility } = useUploaderKit();
  const input = useRef<HTMLInputElement>(null);
  const id = useId();
  useEffect(() => {
    if (visibility !== "open" && input.current) input.current.value = "";
    return () => {
      if (input.current) input.current.value = "";
    };
  }, [visibility]);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const password = input.current?.value;
    if (!password || pending[item.id]) return;
    if (input.current) input.current.value = "";
    void submitPassword(batchId, item.id, password);
  };
  return (
    <form autoComplete="off" onSubmit={submit} className="grid gap-1.5 py-1">
      <label htmlFor={id} className="text-xs font-medium">
        {labels.password}
      </label>
      <InlineTextField
        label={labels.password}
        id={id}
        ref={input}
        type="password"
        autoComplete="new-password"
        maxLength={256}
        required
        disabled={pending[item.id] || pending[batchId]}
        className="h-7 min-w-0 w-full"
      />
      <div className="flex min-w-0 flex-wrap items-center gap-1.5">
        <Button type="submit" className="h-7" disabled={pending[item.id] || pending[batchId]}>
          {pending[item.id] && <Spinner aria-hidden="true" className="size-3.5" />}
          {labels.unlock}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="text-muted-foreground"
          disabled={pending[item.id] || pending[batchId]}
          onClick={onDefer}
        >
          {labels.providePasswordLater}
        </Button>
      </div>
      {item.reasonCode === "PASSWORD_INVALID" && (
        <p role="alert" className="text-xs text-destructive">
          {labels.passwordInvalid}
        </p>
      )}
    </form>
  );
}
function FileActions({
  batchId,
  item,
  transfer,
  labels,
}: {
  batchId: string;
  item: UploaderItem;
  transfer?: UploaderTransfer | undefined;
  labels: UploaderQueueLabels;
}) {
  const { cancelItem, retryItem, resumeItem, pending, pendingOperations } = useUploaderQueue();
  const input = useRef<HTMLInputElement>(null);
  const busy = Boolean(pending[item.id] || pending[batchId]);
  const unfinished = item.status !== "completed" && item.status !== "canceled";
  const retry =
    (transfer?.status === "failed" &&
      item.status === "waiting_upload" &&
      ["initiated", "uploading"].includes(item.uploadStatus)) ||
    (item.uploadStatus === "completed" &&
      (["failed", "blocked"].includes(item.status) ||
        (item.status === "completed" && retryClassification(item))));
  const resume =
    item.status === "waiting_upload" &&
    !transfer &&
    ["initiated", "uploading"].includes(item.uploadStatus);
  if (!(retry || resume || unfinished)) return null;
  return (
    <Card className="flex min-w-0 flex-row flex-wrap items-center justify-between gap-2 rounded-md border p-2 ring-0 shadow-none!">
      <span className="min-w-[5rem] flex-1 text-xs font-medium text-muted-foreground">
        {transfer?.status === "failed"
          ? labels.itemStatus.failed
          : queuedRetry(item)
            ? labels.queuedForRetry
            : labels.itemStatus[item.status]}
      </span>
      <div className="ms-auto flex min-w-0 flex-wrap items-center justify-end gap-1.5">
        {retry && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={busy}
            onClick={() => void retryItem(batchId, item.id)}
          >
            {pendingOperations[item.id] === "retry" && (
              <Spinner aria-hidden="true" className="size-3.5" />
            )}
            {retryClassification(item) ? labels.retryClassification : labels.retry}
          </Button>
        )}
        {resume && (
          <>
            <FileField
              ref={input}
              label={labels.resume}
              aria-label={labels.resume}
              tabIndex={-1}
              className="sr-only"
              onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                event.currentTarget.value = "";
                if (file) void resumeItem(batchId, item.id, file);
              }}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busy}
              onClick={() => input.current?.click()}
            >
              {labels.resume}
            </Button>
          </>
        )}
        {unfinished && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-destructive hover:text-destructive"
            disabled={busy}
            onClick={() => void cancelItem(batchId, item.id)}
          >
            {pendingOperations[item.id] === "cancelItem" && (
              <Spinner aria-hidden="true" className="size-3.5" />
            )}
            {labels.cancel}
          </Button>
        )}
      </div>
    </Card>
  );
}
function DeferredPassword({
  batchId,
  item,
  labels,
}: {
  batchId: string;
  item: UploaderItem;
  labels: UploaderQueueLabels;
}) {
  const [open, setOpen] = useState(false);
  const { setPasswordDeferred, deferredPasswordIds, pending } = useUploaderQueue();
  const busy = Boolean(pending[item.id] || pending[batchId]);
  const deferred = Boolean(deferredPasswordIds[item.id]);
  const defer = () => {
    setOpen(false);
    setPasswordDeferred(batchId, item.id, true);
  };
  const resume = () => {
    setPasswordDeferred(batchId, item.id, false);
    setOpen(true);
  };
  return (
    <Card
      data-uploader-password-attention
      className="grid min-w-0 gap-2 rounded-md border border-amber-600/40 p-2 ring-0 shadow-none!"
    >
      <div className="grid min-w-0 gap-1">
        <p className="flex items-center gap-1.5 text-xs font-medium">
          <Lock aria-hidden="true" className="size-3.5 shrink-0 text-amber-600" />
          {deferred ? labels.passwordDeferred : labels.passwordRequired}
        </p>
        <p className="text-xs text-muted-foreground">
          {deferred ? labels.passwordDeferredDescription : labels.passwordRequiredDescription}
        </p>
      </div>
      {open ? (
        <PasswordPrompt batchId={batchId} item={item} labels={labels} onDefer={defer} />
      ) : (
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          <Button type="button" variant="outline" size="sm" disabled={busy} onClick={resume}>
            {labels.resumeProcessing}
          </Button>
          {!deferred && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-muted-foreground"
              disabled={busy}
              onClick={defer}
            >
              {labels.providePasswordLater}
            </Button>
          )}
        </div>
      )}
    </Card>
  );
}
function VerifiedUploadDetail({
  batchId,
  item,
  labels,
}: {
  batchId: string;
  item: UploaderItem;
  labels: UploaderQueueLabels;
}) {
  const { cancelItem, pending, pendingOperations } = useUploaderQueue();
  const ready = item.status === "waiting_processing";
  return (
    <Card
      data-uploader-verified-upload
      className="flex min-w-0 flex-row flex-wrap items-start justify-between gap-2 rounded-md border p-2 ring-0 shadow-none!"
    >
      <div className="grid min-w-[6rem] flex-1 gap-1.5">
        <p className="flex min-w-0 items-center gap-1.5 text-xs font-medium">
          <CircleCheck aria-hidden="true" className="size-3.5 shrink-0 text-emerald-600" />
          {labels.verificationStored}
        </p>
        <p className="text-xs text-muted-foreground">{labels.verificationStoredDescription}</p>
        <p className="text-xs text-muted-foreground tabular-nums">
          {labels.uploadBytes(
            labels.formatBytes(item.receivedBytes),
            labels.formatBytes(item.totalBytes),
          )}
        </p>
      </div>
      {ready && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="ms-auto shrink-0 text-destructive hover:text-destructive"
          disabled={pending[item.id] || pending[batchId]}
          onClick={() => void cancelItem(batchId, item.id)}
        >
          {pendingOperations[item.id] === "cancelItem" && (
            <Spinner aria-hidden="true" className="size-3.5" />
          )}
          {labels.cancel}
        </Button>
      )}
    </Card>
  );
}
function FileAiActivity({
  item,
  labels,
  className,
}: {
  item: UploaderItem;
  labels: UploaderQueueLabels;
  className: string;
}) {
  if (!item.aiUsage?.length) return null;
  return (
    <AiActivityMeta
      rows={item.aiUsage}
      labels={labels.aiActivityLabels}
      locale={labels.aiActivityLocale}
      purposeLabel={labels.aiActivityPurposeLabel}
      moduleLabel={labels.aiActivityModuleLabel}
      className={className}
    />
  );
}
function AutoTraceCollapsible({
  autoOpen,
  ...props
}: Omit<ComponentProps<typeof TraceCollapsible>, "open" | "onOpenChange" | "defaultOpen"> & {
  autoOpen: boolean;
}) {
  const [open, setOpen] = useState(autoOpen);
  useLayoutEffect(() => setOpen(autoOpen), [autoOpen]);
  return <TraceCollapsible {...props} open={open} onOpenChange={setOpen} />;
}
function classificationAttention(item: UploaderItem) {
  return (
    Boolean(
      item.classificationReason &&
        item.classificationReason !== "CLASSIFIED" &&
        item.classificationReason !== "DUPLICATE_REUSED",
    ) || item.organizationReason === "FOLDER_REVIEW"
  );
}
function queuedRetry(item: UploaderItem) {
  return (
    item.status === "queued" &&
    ["AI_RATE_LIMITED", "AI_RATE_LIMITED_CLASSIFICATION"].includes(item.reasonCode ?? "")
  );
}
function retryClassification(item: UploaderItem) {
  return (
    item.classificationReason === "CLASSIFICATION_UNAVAILABLE" ||
    item.reasonCode === "AI_CLASSIFICATION_RETRIES_EXHAUSTED"
  );
}
function ItemTrace({
  batchId,
  item,
  transfer,
  labels,
  renderFileIcon,
  phase,
}: {
  batchId: string;
  item: UploaderItem;
  transfer?: UploaderTransfer | undefined;
  labels: UploaderQueueLabels;
  renderFileIcon?: UploaderFileIconRenderer | undefined;
  phase: "upload" | "processing";
}) {
  const { preflight } = useUploaderQueue();
  const inspection =
    item.encryption ?? (item.status === "needs_password" ? "encrypted" : preflight[item.id]);
  const state =
    phase === "upload" && item.uploadStatus === "completed"
      ? undefined
      : itemTraceState(item, transfer);
  const received = Math.max(item.receivedBytes, transfer?.receivedBytes ?? 0);
  const bytes = Math.min(item.totalBytes, received);
  return (
    <Card
      data-uploader-motion-key={`${phase}:${item.id}`}
      className="min-w-0 gap-0 rounded-md border p-0 ring-0 shadow-xs"
    >
      <AutoTraceCollapsible
        autoOpen={
          item.status !== "canceled" &&
          (phase === "upload"
            ? item.uploadStatus !== "completed"
            : item.status !== "completed" || classificationAttention(item))
        }
      >
        <TraceCollapsibleTrigger className="w-full! min-w-0 rounded-md p-2 hover:bg-muted/40">
          <TraceLine
            {...(state ? { status: state } : {})}
            className="w-full! min-w-0 flex-1 data-[status=pending]:opacity-100!"
            style={{ display: "grid", gridTemplateColumns: "40px minmax(0,1fr) minmax(0,35%)" }}
          >
            <FileVisual
              name={item.fileName}
              mimeType={item.mimeType}
              renderFileIcon={renderFileIcon}
            />
            <FileSummary
              name={item.fileName}
              mimeType={item.mimeType}
              size={item.totalBytes}
              inspection={inspection}
              labels={labels}
            />
            <TraceDescription
              className={`w-full min-w-0 whitespace-normal break-words text-end tabular-nums ${state === "error" ? "text-destructive!" : "text-muted-foreground!"}`}
            >
              <TraceStatusBadge
                fileHeader
                status={
                  phase === "upload" && item.uploadStatus === "completed"
                    ? "completed"
                    : transfer?.status === "sending"
                      ? "running"
                      : transfer?.status === "failed"
                        ? "failed"
                        : item.status === "completed" &&
                            phase === "processing" &&
                            classificationAttention(item)
                          ? "blocked"
                          : item.status
                }
              >
                {phase === "upload" && item.uploadStatus === "completed"
                  ? item.deduplicated
                    ? labels.duplicateReused
                    : labels.uploaded
                  : transfer?.status === "failed"
                    ? labels.itemStatus.failed
                    : item.status === "needs_password"
                      ? labels.pendingProcessing
                      : transfer?.status === "sending"
                        ? labels.uploading
                        : queuedRetry(item)
                          ? labels.queuedForRetry
                          : item.status === "completed" && classificationAttention(item)
                            ? labels.classificationReview
                            : labels.itemStatus[item.status]}
              </TraceStatusBadge>
              {item.stage === "upload" && item.totalBytes > 0 && transfer?.status === "sending" && (
                <span className="block tabular-nums">
                  {Math.round((bytes / item.totalBytes) * 100)}%
                </span>
              )}
            </TraceDescription>
          </TraceLine>
        </TraceCollapsibleTrigger>
        <TraceCollapsibleContent className="m-0 border-0 px-2 pb-2">
          <div data-uploader-trace className="min-w-0 border-t pt-1">
            <Trace className="relative grid! min-w-0 gap-0!">
              {stages
                .filter((stage) =>
                  phase === "upload"
                    ? stage === "upload" ||
                      (stage === "verifying" &&
                        (item.uploadStatus === "completed" || item.stage === "verifying"))
                    : stage !== "upload" &&
                      (stage === item.stage || item.journal?.some((j) => j.stage === stage)),
                )
                .map((stage) => {
                  const isCurrent =
                    stage === item.stage &&
                    (phase === "processing" ||
                      (item.status !== "queued" && item.status !== "running") ||
                      item.uploadStatus !== "completed");
                  const verifiedUpload =
                    phase === "upload" &&
                    stage === "verifying" &&
                    item.uploadStatus === "completed";
                  // The worker's distinct permanent-object verification belongs only to processing.
                  const events = (
                    phase === "upload" && stage === "verifying" ? [] : (item.journal ?? [])
                  )
                    .filter((j) => j.stage === stage)
                    .slice()
                    .sort((a, b) => a.timestamp.localeCompare(b.timestamp));
                  const latest = events.at(-1);
                  const past = stages.indexOf(stage) < stages.indexOf(item.stage);
                  const step = verifiedUpload
                    ? undefined
                    : past && latest
                      ? latest.status === "skipped"
                        ? "pending"
                        : undefined
                      : stageTraceState(stage, item, transfer);
                  const detail = verifiedUpload
                    ? labels.journalStatus.completed
                    : isCurrent && item.status === "canceled"
                      ? labels.itemStatus.canceled
                      : stage === "upload"
                        ? labels.uploadBytes(
                            labels.formatBytes(bytes),
                            labels.formatBytes(item.totalBytes),
                          )
                        : stage === "indexing" && item.reasonCode === "DUPLICATE_REUSED"
                          ? labels.duplicateIndexReused
                          : stage === "indexing" && item.chunkCount !== null
                            ? labels.indexedChunks(item.chunkCount)
                            : isCurrent && item.status === "needs_password"
                              ? labels.passwordRequired
                              : past && latest
                                ? latest.status === "skipped"
                                  ? labels.skipped
                                  : labels.journalStatus.completed
                                : latest
                                  ? labels.journalStatus[latest.status]
                                  : step === "running"
                                    ? labels.journalStatus.running
                                    : step === "error"
                                      ? labels.journalStatus.failed
                                      : step === "pending"
                                        ? labels.itemStatus[item.status]
                                        : labels.journalStatus.completed;
                  const stageLabel = labels.stage[stage];
                  let stageStatus: string;
                  if (verifiedUpload || (stage === "upload" && item.uploadStatus === "completed"))
                    stageStatus = "completed";
                  else if (isCurrent && item.status !== "completed")
                    stageStatus = transfer?.status === "failed" ? "failed" : item.status;
                  else if (past || item.status === "completed")
                    stageStatus = latest?.status === "skipped" ? "skipped" : "completed";
                  else stageStatus = latest?.status ?? "pending";
                  return (
                    <AutoTraceCollapsible
                      key={stage}
                      autoOpen={
                        !["completed", "skipped", "canceled"].includes(stageStatus) ||
                        (isCurrent &&
                          (queuedRetry(item) ||
                            (phase === "processing" && classificationAttention(item))))
                      }
                      data-uploader-stage-segment
                      className="relative w-full! min-w-0 px-1 py-0.5 before:pointer-events-none before:absolute before:top-0 before:start-[14px] before:h-1 before:w-px before:bg-border first:before:hidden after:pointer-events-none after:absolute after:top-[24px] after:bottom-0 after:start-[14px] after:w-px after:bg-border last:after:hidden"
                    >
                      <TraceCollapsibleTrigger
                        className={`w-full! min-w-0 rounded-sm px-1.5 py-1 hover:bg-muted/50 ${isCurrent ? "bg-muted/50" : ""}`}
                      >
                        <TraceLine
                          {...(step ? { status: step } : {})}
                          className="w-full! min-w-0 flex-1 data-[status=pending]:opacity-100!"
                          style={{
                            display: "grid",
                            gridTemplateColumns: "minmax(0,1fr) minmax(0,40%)",
                            alignItems: "start",
                          }}
                        >
                          <span className="flex min-w-0 items-start gap-1.5">
                            <TraceIcon
                              data-uploader-stage-icon
                              className="relative z-10 rounded-full bg-card"
                            >
                              <StateIcon state={step} {...(isCurrent ? { item } : {})} />
                            </TraceIcon>
                            <TraceTitle
                              className="min-w-0 wrap-break-word whitespace-normal text-foreground"
                              style={{
                                whiteSpace: "normal",
                                overflow: "visible",
                                textOverflow: "clip",
                              }}
                            >
                              {stageLabel}
                            </TraceTitle>
                          </span>
                          <TraceDescription
                            className={`min-w-0 whitespace-normal break-words text-end tabular-nums ${step === "error" ? "text-destructive!" : "text-muted-foreground!"}`}
                          >
                            <TraceStatusBadge status={stageStatus}>
                              {isCurrent && queuedRetry(item) ? labels.queuedForRetry : detail}
                            </TraceStatusBadge>
                          </TraceDescription>
                        </TraceLine>
                      </TraceCollapsibleTrigger>
                      <TraceCollapsibleContent className="ms-2 min-w-0 border-0 ps-3">
                        <div className="grid min-w-0 grid-cols-1 gap-2">
                          {stage === "upload" &&
                            item.stage === "upload" &&
                            item.uploadStatus !== "completed" && (
                              <progress
                                max={item.totalBytes}
                                value={bytes}
                                aria-label={labels.stage.upload}
                                className="ms-5 h-1 w-[calc(100%_-_20px)] accent-primary"
                              />
                            )}
                          {verifiedUpload && (
                            <VerifiedUploadDetail batchId={batchId} item={item} labels={labels} />
                          )}
                          {events.length > 0 && (
                            <div
                              data-uploader-journal-details
                              className="grid min-w-0 grid-cols-1 gap-1 border-s border-border ps-3"
                            >
                              {events.map((j) => (
                                <div
                                  key={j.id}
                                  data-uploader-journal-event
                                  className="grid min-w-0 grid-cols-1 gap-1 py-0.5 text-xs"
                                >
                                  <div className="flex min-w-0 flex-wrap items-start gap-1.5">
                                    <span className="mt-0.5 flex size-3.5 shrink-0 items-center justify-center [&_svg]:size-3">
                                      <StateIcon
                                        state={
                                          j.status === "running"
                                            ? "running"
                                            : j.status === "skipped" ||
                                                j.status === "needs_password"
                                              ? "pending"
                                              : j.status === "completed"
                                                ? undefined
                                                : "error"
                                        }
                                      />
                                    </span>
                                    <span className="min-w-0 flex-1 wrap-break-word font-medium leading-snug">
                                      {labels.journalStep(j.substep, stage)}
                                    </span>
                                    <TraceStatusBadge status={j.status}>
                                      {labels.journalStatus[j.status]}
                                    </TraceStatusBadge>
                                  </div>
                                  <div className="ms-5 flex min-w-0 items-baseline gap-1 text-[0.625rem] text-muted-foreground tabular-nums">
                                    <span className="min-w-0 wrap-break-word">
                                      {labels.formatTime(j.timestamp)}
                                      {j.attempt !== undefined
                                        ? ` · ${labels.attempt(j.attempt)}`
                                        : ""}
                                    </span>
                                    {j.durationMs != null && (
                                      <>
                                        <span
                                          aria-hidden="true"
                                          className="min-w-2 flex-1 border-b border-dotted border-muted-foreground/40"
                                        />
                                        <span className="shrink-0 whitespace-nowrap text-end">
                                          {labels.formatDuration(j.durationMs)}
                                        </span>
                                      </>
                                    )}
                                  </div>
                                  {(j.detail || j.reasonCode) && (
                                    <span className="wrap-break-word text-muted-foreground">
                                      {j.detail ?? labels.reason(j.reasonCode ?? "")}
                                    </span>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                          {stage === "indexing" &&
                            (item.status === "completed" || item.status === "blocked") &&
                            item.classificationReason && (
                              <p className="ms-5 text-xs text-muted-foreground wrap-break-word">
                                {[
                                  item.category ? labels.categoryLabel(item.category) : null,
                                  item.folderName,
                                  labels.reason(item.classificationReason),
                                  item.organizationReason
                                    ? labels.reason(item.organizationReason)
                                    : null,
                                ]
                                  .filter(Boolean)
                                  .join(" · ")}
                              </p>
                            )}
                          {stage === "indexing" &&
                            item.status === "completed" &&
                            !!item.indexedChunkSummaries?.length && (
                              <div
                                className="grid min-w-0 gap-1 border-s border-border ps-3"
                                data-uploader-chunk-summaries
                              >
                                {item.indexedChunkSummaries.map((chunk) => (
                                  <div
                                    className="grid min-w-0 gap-0.5 py-0.5 text-xs"
                                    key={chunk.ordinal}
                                  >
                                    <div className="flex min-w-0 items-center gap-1.5">
                                      <CircleCheck className="size-3.5 shrink-0 text-emerald-600" />
                                      <span className="min-w-0 flex-1">
                                        {labels.chunkNumber(chunk.ordinal + 1)}
                                      </span>
                                      <TraceStatusBadge status="completed">
                                        {labels.journalStatus.completed}
                                      </TraceStatusBadge>
                                    </div>
                                    <div className="ms-5 flex min-w-0 flex-wrap items-baseline gap-1 text-[0.625rem] text-muted-foreground tabular-nums">
                                      {chunk.sourcePage !== null && (
                                        <>
                                          <span>{labels.chunkPage(chunk.sourcePage)}</span>
                                          <span
                                            aria-hidden="true"
                                            className="min-w-2 flex-1 border-b border-dotted border-muted-foreground/40"
                                          />
                                        </>
                                      )}
                                      <span>{labels.chunkRows(chunk.rowStart, chunk.rowEnd)}</span>
                                    </div>
                                  </div>
                                ))}
                                {item.chunkCount !== null &&
                                  item.chunkCount > item.indexedChunkSummaries.length && (
                                    <p className="text-xs text-muted-foreground">
                                      {labels.moreChunks(
                                        item.chunkCount - item.indexedChunkSummaries.length,
                                      )}
                                    </p>
                                  )}
                              </div>
                            )}
                          {isCurrent && item.status === "needs_password" && (
                            <div className="min-w-0">
                              <DeferredPassword batchId={batchId} item={item} labels={labels} />
                            </div>
                          )}
                          {isCurrent && !verifiedUpload && item.status !== "needs_password" && (
                            <div className="min-w-0 space-y-2">
                              {item.reasonCode &&
                                ![
                                  "PASSWORD_INVALID",
                                  "PASSWORD_REQUIRED",
                                  "PASSWORD_RESUME",
                                ].includes(item.reasonCode) && (
                                  <p className="mt-1 text-xs text-muted-foreground" role="status">
                                    {labels.reason(item.reasonCode)}
                                  </p>
                                )}
                              {transfer?.status === "failed" && (
                                <p className="mt-1 text-xs text-destructive" role="alert">
                                  {labels.transferFailed}
                                </p>
                              )}
                              <FileActions
                                batchId={batchId}
                                item={item}
                                transfer={transfer}
                                labels={labels}
                              />
                            </div>
                          )}
                        </div>
                      </TraceCollapsibleContent>
                    </AutoTraceCollapsible>
                  );
                })}
              {phase === "processing" && item.status === "completed" && (
                <div
                  data-uploader-stage-segment
                  className="relative min-w-0 p-2 before:absolute before:top-0 before:start-[14px] before:h-1.5 before:w-px before:bg-border"
                >
                  <StepLine title={labels.processingCompleted} state={undefined} />
                </div>
              )}
            </Trace>
          </div>
        </TraceCollapsibleContent>
      </AutoTraceCollapsible>
      {phase === "processing" && (
        <FileAiActivity item={item} labels={labels} className="mx-2 border-t py-1" />
      )}
    </Card>
  );
}
function batchActive(
  batch: UploaderBatch,
  transfers: Readonly<Record<string, UploaderTransfer>>,
  pending?: Readonly<Record<string, boolean>>,
) {
  return (
    Boolean(pending?.[batch.id]) ||
    batch.items.some(
      (i) =>
        pending?.[i.id] ||
        i.status === "queued" ||
        i.status === "running" ||
        transfers[i.id]?.status === "pending" ||
        transfers[i.id]?.status === "sending",
    )
  );
}
function BatchSummary({
  batch,
  transfers,
  labels,
  onViewFiles,
  onViewImportHistory,
}: {
  batch: UploaderBatch;
  transfers: Readonly<Record<string, UploaderTransfer>>;
  labels: UploaderQueueLabels;
} & UploaderNavigation) {
  const { dismiss } = useUploaderKit();
  const count = (predicate: (i: UploaderItem) => boolean) => batch.items.filter(predicate).length;
  const values = [
    [labels.uploaded, count((i) => i.uploadStatus === "completed" && !i.deduplicated)],
    ...(batch.items.some((i) => i.deduplicated)
      ? [[labels.duplicates, count((i) => Boolean(i.deduplicated))] as const]
      : []),
    [
      labels.processed,
      count((i) => i.status === "completed" && i.reasonCode !== "DUPLICATE_REUSED"),
    ],
    ...(batch.items.some((i) => i.classificationReason)
      ? ([
          [labels.classified, count((i) => i.classificationReason === "CLASSIFIED")],
          [labels.organized, count((i) => i.organizationReason === "FOLDER_ASSIGNED")],
          [labels.classificationReview, count(classificationAttention)],
        ] as const)
      : []),
    [labels.pendingPassword, count((i) => i.status === "needs_password")],
    [
      labels.pendingUpload,
      count((i) => i.status === "waiting_upload" && transfers[i.id]?.status !== "failed"),
    ],
    [labels.canceled, count((i) => i.status === "canceled")],
    [
      labels.failed,
      count(
        (i) =>
          i.status === "failed" || i.status === "blocked" || transfers[i.id]?.status === "failed",
      ),
    ],
  ] as const;
  return (
    <Card
      className="grid min-w-0 gap-3 rounded-md border p-3 ring-0 shadow-none!"
      role="region"
      aria-label={labels.summary}
    >
      <dl className="grid grid-cols-2 gap-x-3 gap-y-2">
        {values.map(([label, value]) => (
          <div className="flex justify-between gap-2 text-xs" key={label}>
            <dt className="text-muted-foreground">{label}</dt>
            <dd
              className={`font-medium tabular-nums ${value > 0 && label === labels.canceled ? "text-destructive" : ""}`}
            >
              {value}
            </dd>
          </div>
        ))}
      </dl>
      <p className="text-xs text-muted-foreground">
        {batch.items.every((i) => i.status === "completed" && !classificationAttention(i))
          ? labels.summaryComplete
          : batch.items.some(
                (i) =>
                  i.status === "needs_password" ||
                  i.status === "waiting_upload" ||
                  i.status === "waiting_processing",
              )
            ? labels.summaryPending
            : labels.summaryIssues}
      </p>
      {batch.items.some(
        (item) => item.deduplicated || item.classificationReason || item.aiUsage?.length,
      ) && (
        <ul className="divide-y border-t">
          {batch.items
            .filter(
              (item) => item.deduplicated || item.classificationReason || item.aiUsage?.length,
            )
            .map((item) => (
              <li key={item.id} className="min-w-0 py-2 text-xs">
                <p className="truncate font-medium" title={item.fileName}>
                  {item.fileName}
                </p>
                {item.deduplicated && (
                  <p className="text-muted-foreground">
                    {labels.duplicateReused}
                    {item.reasonCode === "DUPLICATE_REUSED"
                      ? ` · ${labels.duplicateIndexReused}`
                      : ""}
                  </p>
                )}
                {item.classificationReason && (
                  <p className="wrap-break-word text-muted-foreground">
                    {[
                      item.category ? labels.categoryLabel(item.category) : null,
                      item.folderName,
                      labels.reason(item.classificationReason),
                      item.organizationReason && item.classificationReason === "CLASSIFIED"
                        ? labels.reason(item.organizationReason)
                        : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                )}
                <FileAiActivity item={item} labels={labels} className="mt-1.5" />
              </li>
            ))}
        </ul>
      )}
      {(onViewFiles || onViewImportHistory) && (
        <div className="flex flex-wrap items-center gap-2 border-t pt-3">
          {onViewFiles && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                dismiss(false);
                onViewFiles(batch.id);
              }}
            >
              {labels.viewFiles}
            </Button>
          )}
          {onViewImportHistory && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                dismiss(false);
                onViewImportHistory(batch.id);
              }}
            >
              {labels.viewImportHistory}
            </Button>
          )}
        </div>
      )}
    </Card>
  );
}
function ConversationStep({
  number,
  title,
  description,
  stepName,
  next,
  current,
  children,
}: {
  number: number;
  title: string;
  description: string;
  stepName: string;
  next?: boolean;
  current?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(Boolean(current));
  const { scrollRequest } = useUploaderQueue();
  useLayoutEffect(() => {
    if (scrollRequest?.step === number) setOpen(true);
  }, [scrollRequest, number]);
  const cleanTitle = title.trim().startsWith(stepName.trim())
    ? title
        .trim()
        .slice(stepName.trim().length)
        .replace(/^[ .·:—–-]+/, "")
    : title.includes(" · ")
      ? title.split(" · ").slice(1).join(" · ")
      : title;
  const heading = cleanTitle || title;
  return (
    <section
      data-uploader-step={number}
      data-uploader-motion-key={`step:${number}`}
      aria-label={`${stepName} · ${heading}`}
      {...(current ? { "aria-current": "step" as const } : {})}
      className="grid min-w-0 grid-cols-[max-content_18px_minmax(0,1fr)] gap-x-1"
    >
      <span
        data-uploader-step-number
        className="min-w-0 self-start text-end text-xs font-normal leading-5 text-muted-foreground"
        title={stepName}
      >
        {stepName}
      </span>
      <div className="relative flex justify-center">
        <span
          aria-hidden="true"
          data-uploader-step-icon
          className="relative z-10 mt-px flex size-[18px] items-center justify-center bg-background text-muted-foreground"
        >
          {number === 1 ? (
            <UploadCloud className="size-3.5" />
          ) : number === 2 ? (
            <ScanText className="size-3.5" />
          ) : (
            <ListChecks className="size-3.5" />
          )}
        </span>
        {(next || current) && (
          <span
            aria-hidden="true"
            data-uploader-connector="solid"
            className={`pointer-events-none absolute top-[22px] start-1/2 w-0 border-s border-solid border-border ${next ? "bottom-[-14px]" : "bottom-0"}`}
          />
        )}
      </div>
      <Collapsible open={open} onOpenChange={setOpen} className="grid min-w-0 content-start gap-2">
        <div className="grid min-w-0 gap-0.5">
          <h3 className="min-h-5 min-w-0 text-sm font-semibold">
            <CollapsibleTrigger className="group/step-trigger flex w-full min-w-0 items-center justify-between gap-2 rounded-md text-start outline-none focus-visible:ring-2 focus-visible:ring-ring/30">
              <span className="min-w-0">{heading}</span>
              <ChevronDown
                aria-hidden="true"
                className="size-3.5 shrink-0 text-muted-foreground transition-transform group-aria-expanded/step-trigger:rotate-180 motion-reduce:transition-none"
              />
            </CollapsibleTrigger>
          </h3>
          <p className="text-xs leading-snug text-muted-foreground">{description}</p>
        </div>
        <CollapsiblePanel
          keepMounted
          className="min-w-0 duration-200 ease-out motion-reduce:transition-none"
        >
          <div className="grid min-w-0 gap-2">{children}</div>
        </CollapsiblePanel>
      </Collapsible>
    </section>
  );
}
/** Stable partition: terminal transfers first; pending and active transfers remain at the bottom. */
export function completedFirstUploadItems<T extends Pick<UploaderItem, "uploadStatus">>(
  items: readonly T[],
) {
  const rank = (item: T) =>
    item.uploadStatus === "completed"
      ? 0
      : item.uploadStatus === "failed" || item.uploadStatus === "canceled"
        ? 1
        : 2;
  return [...items].sort((left, right) => rank(left) - rank(right));
}

function ConversationBatch({
  batch,
  labels,
  renderFileIcon,
  onViewFiles,
  onViewImportHistory,
}: {
  batch: UploaderBatch;
  labels: UploaderQueueLabels;
  renderFileIcon?: UploaderFileIconRenderer | undefined;
} & UploaderNavigation) {
  const queue = useUploaderQueue();
  const { transfers, connected, summaryBatchId } = queue;
  const processingStarted = isProcessingStarted(batch);
  const summary = summaryBatchId === batch.id && canViewSummary(batch, queue);
  return (
    <div className="grid min-w-0 gap-4">
      <ConversationStep
        number={1}
        stepName={labels.cardStep(1)}
        title={labels.selectStep}
        description={labels.uploadStepDescription}
        next={processingStarted || summary}
        current={!(processingStarted || summary)}
      >
        <section aria-label={labels.selectedFiles} className="grid min-w-0 gap-1">
          <h3 className="text-xs font-medium">
            {labels.selectedFiles} ({batch.total})
          </h3>
          <ul className="grid min-w-0 gap-2">
            {completedFirstUploadItems(batch.items).map((item) => (
              <li key={item.id} className="min-w-0">
                <ItemTrace
                  key={item.id}
                  batchId={batch.id}
                  item={item}
                  transfer={transfers[item.id]}
                  labels={labels}
                  renderFileIcon={renderFileIcon}
                  phase="upload"
                />
              </li>
            ))}
          </ul>
        </section>
      </ConversationStep>
      {processingStarted && (
        <ConversationStep
          number={2}
          stepName={labels.cardStep(2)}
          title={labels.processStep}
          description={labels.processStepDescription}
          next={summary}
          current={!summary}
        >
          <div className="grid min-w-0 gap-2">
            {(
              [
                { key: "completed", statuses: ["completed"], title: labels.itemStatus.completed },
                { key: "failed", statuses: ["failed"], title: labels.itemStatus.failed },
                { key: "canceled", statuses: ["canceled"], title: labels.itemStatus.canceled },
                {
                  key: "attention",
                  statuses: ["needs_password", "blocked", "waiting_processing", "waiting_upload"],
                  title: labels.pendingProcessing,
                },
                {
                  key: "processing",
                  statuses: ["queued", "running"],
                  title: labels.itemStatus.running,
                },
              ] as const
            ).flatMap((group) => {
              const items = batch.items.filter(
                (item) =>
                  item.uploadStatus === "completed" &&
                  (item.status === "completed" && classificationAttention(item)
                    ? group.key === "attention"
                    : (group.statuses as readonly string[]).includes(item.status)),
              );
              return items.length
                ? [
                    <h4
                      key={`heading-${group.key}`}
                      data-uploader-status-group={group.key}
                      className={`text-[11px] font-medium ${group.key === "canceled" || group.key === "failed" ? "text-destructive" : "text-muted-foreground"}`}
                    >
                      {group.title} ({items.length})
                    </h4>,
                    ...items.map((item) => (
                      <ItemTrace
                        phase="processing"
                        key={item.id}
                        batchId={batch.id}
                        item={item}
                        transfer={transfers[item.id]}
                        labels={labels}
                        renderFileIcon={renderFileIcon}
                      />
                    )),
                  ]
                : [];
            })}
          </div>
        </ConversationStep>
      )}
      {!connected && (
        <p role="status" className="text-xs text-muted-foreground">
          {labels.disconnected}
        </p>
      )}
      {summary && (
        <ConversationStep
          number={3}
          stepName={labels.cardStep(3)}
          title={labels.summary}
          description={labels.summaryStepDescription}
          current
        >
          <BatchSummary
            batch={batch}
            transfers={transfers}
            labels={labels}
            onViewFiles={onViewFiles}
            onViewImportHistory={onViewImportHistory}
          />
        </ConversationStep>
      )}
    </div>
  );
}
export function UploaderQueueBody({
  labels: overrides,
  renderFileIcon,
  onViewFiles,
  onViewImportHistory,
}: {
  labels?: UploaderQueueLabelOverrides | undefined;
  renderFileIcon?: UploaderFileIconRenderer | undefined;
} & UploaderNavigation = {}) {
  const labels = uploaderLabels(overrides);
  const { conversationBatchId, batches, problem, draft, summaryBatchId, scrollRequest } =
    useUploaderQueue();
  const batch = batches.find((b) => b.id === conversationBatchId);
  const content = useRef<HTMLDivElement>(null);
  const motionVersion = JSON.stringify([
    conversationBatchId,
    summaryBatchId,
    draft.map((entry) => entry.id),
    batch?.items.map((item) => [item.id, item.status, item.stage, item.uploadStatus]),
  ]);
  useUploaderConversationMotion(content, motionVersion);
  const { following, resumeFollowing } = useUploaderConversationScroll(content, motionVersion);
  useEffect(() => {
    if (!scrollRequest) return;
    const root = content.current;
    const scroll = root?.parentElement;
    if (!(root && scroll)) return;
    scroll.dispatchEvent(new Event("uploader:navigate"));
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const find = () =>
      [...root.querySelectorAll<HTMLElement>("[data-uploader-motion-key]")].find(
        (element) => element.dataset["uploaderMotionKey"] === scrollRequest.key,
      );
    let timer: number | undefined;
    const run = () => {
      const target =
        find() ?? root.querySelector<HTMLElement>(`[data-uploader-step="${scrollRequest.step}"]`);
      if (!target) return;
      const top =
        scroll.scrollTop +
        target.getBoundingClientRect().top -
        scroll.getBoundingClientRect().top -
        8;
      scroll.scrollTo({ top, behavior: reduced ? "instant" : "smooth" });
      target.querySelector<HTMLElement>("button:not([disabled])")?.focus({ preventScroll: true });
    };
    const frame = requestAnimationFrame(() => {
      const target = find();
      const panel = target?.closest<HTMLElement>('[data-slot="collapsible-panel"]');
      if (!reduced && panel && panel.clientHeight + 2 < panel.scrollHeight)
        timer = window.setTimeout(run, 210);
      else run();
    });
    return () => {
      cancelAnimationFrame(frame);
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [scrollRequest]);
  const message =
    problem === "start_failed"
      ? labels.startFailed
      : problem === "action_failed"
        ? labels.actionFailed
        : problem === "resume_mismatch"
          ? labels.resumeMismatch
          : null;
  return (
    <div
      ref={content}
      className="flex min-h-full min-w-0 flex-col justify-end gap-3 [&_[data-slot=trace]]:gap-1.5 [&_[data-slot=trace-line]]:gap-2 [&_[data-slot=trace-line]]:text-xs [&_[data-slot=trace-icon]]:size-3.5 [&_[data-slot=trace-collapsible-content]]:ease-out motion-reduce:[&_[data-slot=trace-collapsible-content]]:transition-none"
    >
      <div
        aria-hidden="true"
        data-uploader-leading-space
        className="shrink-0"
        style={{ height: "var(--uploader-leading-space, 0px)" }}
      />
      {batch &&
      !following &&
      batch.items.some((item) =>
        ["waiting_upload", "waiting_processing", "queued", "running"].includes(item.status),
      ) ? (
        <div className="sticky top-1 z-20 flex justify-end" data-slot="uploader-resume-following">
          <Button variant="outline" size="sm" type="button" onClick={resumeFollowing}>
            {labels.resumeFollowing}
          </Button>
        </div>
      ) : null}
      {batch ? (
        <ConversationBatch
          batch={batch}
          labels={labels}
          renderFileIcon={renderFileIcon}
          onViewFiles={onViewFiles}
          onViewImportHistory={onViewImportHistory}
        />
      ) : (
        <ConversationStep
          number={1}
          stepName={labels.cardStep(1)}
          title={labels.selectStep}
          description={labels.uploadStepDescription}
          current
        >
          <FileSelection labels={labels} renderFileIcon={renderFileIcon} />
        </ConversationStep>
      )}
      {message && (
        <p role="alert" className="text-xs text-destructive">
          {message}
        </p>
      )}
    </div>
  );
}
export type UploaderNavigation = {
  onViewFiles?: ((batchId: string) => void) | undefined;
  onViewImportHistory?: ((batchId: string) => void) | undefined;
};
function BatchFooterCounts({
  batch,
  transfers,
  labels,
}: {
  batch: UploaderBatch;
  transfers: Readonly<Record<string, UploaderTransfer>>;
  labels: UploaderQueueLabels;
}) {
  const { requestScroll } = useUploaderQueue();
  const processing = isProcessingStarted(batch);
  const groups: Record<
    "success" | "uploading" | "verifying" | "processing" | "pending" | "canceled" | "failed",
    UploaderItem[]
  > = {
    success: [],
    uploading: [],
    verifying: [],
    processing: [],
    pending: [],
    canceled: [],
    failed: [],
  };
  for (const item of batch.items) {
    const transfer = transfers[item.id];
    if (item.status === "canceled") groups.canceled.push(item);
    else if (item.status === "failed" || item.status === "blocked" || transfer?.status === "failed")
      groups.failed.push(item);
    else if (processing ? item.status === "completed" : item.uploadStatus === "completed")
      groups.success.push(item);
    else if (transfer?.status === "pending" || transfer?.status === "sending")
      groups.uploading.push(item);
    else if (item.status === "queued" || item.status === "running") {
      if (item.stage === "verifying") groups.verifying.push(item);
      else groups.processing.push(item);
    } else groups.pending.push(item);
  }
  const rows = [
    [
      processing ? labels.processed : labels.uploaded,
      groups.success,
      CircleCheck,
      "text-emerald-600",
    ],
    [labels.uploading, groups.uploading, Upload, "text-primary"],
    [labels.stage.verifying, groups.verifying, ScanText, "text-primary"],
    [labels.itemStatus.running, groups.processing, ListChecks, "text-primary"],
    [labels.batchStatus.pending, groups.pending, Circle, "text-amber-600"],
    [labels.canceled, groups.canceled, CircleX, "text-destructive"],
    [labels.failed, groups.failed, CircleAlert, "text-destructive"],
  ] as const;
  return (
    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1 text-xs tabular-nums">
      <Tooltip>
        <TooltipTrigger
          delay={200}
          closeOnClick
          render={
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-6 gap-1 px-1.5 font-medium"
              aria-label={labels.batchTitle(batch.total)}
              onClick={() => requestScroll(1, "step:1")}
            >
              <ListChecks aria-hidden="true" className="size-3.5" />
              {batch.total}
            </Button>
          }
        />
        <TooltipPopup side="top">{labels.batchTitle(batch.total)}</TooltipPopup>
      </Tooltip>
      {rows.map(([label, items, Icon, color]) => {
        const first = items[0];
        if (!first) return null;
        const step = processing && first.uploadStatus === "completed" ? 2 : 1;
        const phase = step === 2 ? "processing" : "upload";
        const accessible = `${label} ${items.length}`;
        return (
          <Tooltip key={label}>
            <TooltipTrigger
              delay={200}
              closeOnClick
              render={
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className={`h-6 gap-1 px-1.5 font-medium ${color}`}
                  aria-label={accessible}
                  onClick={() => requestScroll(step, `${phase}:${first.id}`)}
                >
                  <Icon aria-hidden="true" className="size-3.5" />
                  {items.length}
                </Button>
              }
            />
            <TooltipPopup side="top">{accessible}</TooltipPopup>
          </Tooltip>
        );
      })}
    </div>
  );
}
export function UploaderQueueFooter({
  labels: overrides,
}: { labels?: UploaderQueueLabelOverrides | undefined } & UploaderNavigation = {}) {
  const labels = uploaderLabels(overrides),
    queue = useUploaderQueue();
  const batch = queue.batches.find((b) => b.id === queue.conversationBatchId);
  const busy = hasBrowserTransfer(queue);
  if (batch && queue.summaryBatchId === batch.id && canViewSummary(batch, queue)) {
    return (
      <div className="flex min-w-0 items-center justify-end gap-2 border-t p-3 sm:px-4">
        <Button type="button" disabled={busy} onClick={queue.newConversation}>
          {labels.doneAction}
        </Button>
      </div>
    );
  }
  if (batch) {
    const ready = canStartProcessing(batch, queue);
    const review = canViewSummary(batch, queue);
    const active = batchActive(batch, queue.transfers, queue.pending);
    const startingProcessing = queue.pendingOperations[batch.id] === "process";
    const cancelingBatch = queue.pendingOperations[batch.id] === "cancelBatch";
    return (
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-t p-3 sm:px-4">
        <BatchFooterCounts batch={batch} transfers={queue.transfers} labels={labels} />
        {ready || review || startingProcessing ? (
          <Button
            type="button"
            disabled={startingProcessing}
            className="ms-auto shrink-0"
            onClick={() =>
              ready ? void queue.startProcessing(batch.id) : queue.viewSummary(batch.id)
            }
          >
            {startingProcessing && <Spinner aria-hidden="true" className="size-3.5" />}
            {ready || startingProcessing ? labels.startProcessing : labels.continueSummary}
            {!startingProcessing && <ArrowRight aria-hidden="true" className="size-3.5" />}
          </Button>
        ) : (
          (active || cancelingBatch) && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="ms-auto shrink-0 text-destructive hover:text-destructive"
              disabled={
                queue.pending[batch.id] || batch.items.some((item) => queue.pending[item.id])
              }
              onClick={() => void queue.cancelBatch(batch.id)}
            >
              {cancelingBatch && <Spinner aria-hidden="true" className="size-3.5" />}
              {labels.cancelBatch}
            </Button>
          )
        )}
      </div>
    );
  }
  return (
    <div className="mt-auto flex items-center justify-between gap-2 border-t p-3 sm:px-4">
      <span className="text-xs text-muted-foreground" aria-live="polite">
        {queue.starting
          ? labels.preparing
          : queue.draft.length > 0
            ? `${labels.selectedFiles} (${queue.draft.length})`
            : ""}
      </span>
      <Button
        type="button"
        disabled={
          busy ||
          !queue.draft.length ||
          queue.draft.some((entry) => entry.inspection === "checking")
        }
        onClick={() => void queue.start()}
      >
        {queue.starting && <Spinner aria-hidden="true" className="size-3.5" />}
        {labels.start}
        <ArrowRight className="size-3.5" aria-hidden="true" />
      </Button>
    </div>
  );
}
export function useUploaderQueueStatus(overrides?: UploaderQueueLabelOverrides) {
  const queue = useUploaderQueue();
  return uploaderQueueStatus(queue, uploaderLabels(overrides));
}
function UploaderRefreshAction({
  labels: overrides,
}: {
  labels?: UploaderQueueLabelOverrides | undefined;
}) {
  const labels = uploaderLabels(overrides);
  const queue = useUploaderQueue();
  const batch = queue.batches.find((b) => b.id === queue.conversationBatchId);
  const description = useId();
  const lastUpdate = batch?.items.reduce(
    (latest, item) => (item.updatedAt.localeCompare(latest) > 0 ? item.updatedAt : latest),
    batch.createdAt,
  );
  const failed = queue.problem === "refresh_failed";
  const status = queue.refreshing
    ? labels.loading
    : failed
      ? labels.refreshFailed
      : queue.lastRefreshedAt
        ? `${labels.lastRefresh}: ${new Date(queue.lastRefreshedAt).toLocaleTimeString()}`
        : "";
  const title = [
    labels.refresh,
    lastUpdate ? `${labels.lastUpdate}: ${labels.formatTime(lastUpdate)}` : "",
    status,
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <Tooltip>
      <TooltipTrigger
        delay={200}
        closeOnClick
        render={
          <Button
            data-uploader-refresh
            type="button"
            variant="outline"
            size="icon-sm"
            className={`size-6 p-0 shadow-none [&_svg]:size-3.5 ${failed ? "text-destructive" : ""}`}
            aria-label={labels.refresh}
            aria-describedby={description}
            disabled={queue.refreshing}
            aria-busy={queue.refreshing}
            onClick={() => void queue.refreshNow()}
          >
            {queue.refreshing ? (
              <Spinner aria-hidden="true" className="size-3.5" />
            ) : failed ? (
              <CircleAlert aria-hidden="true" className="size-3.5" />
            ) : (
              <RefreshCw aria-hidden="true" className="size-3.5" />
            )}
            <span id={description} className="sr-only" aria-live="polite">
              {status}
            </span>
          </Button>
        }
      />
      <TooltipPopup side="bottom">{title}</TooltipPopup>
    </Tooltip>
  );
}
export function UploaderQueueLayout({
  labels,
  renderFileIcon,
  onViewFiles,
  onViewImportHistory,
  ...props
}: Omit<UploaderLayoutProps, "status" | "children" | "footer"> & {
  labels?: UploaderQueueLabelOverrides | undefined;
  renderFileIcon?: UploaderFileIconRenderer | undefined;
} & UploaderNavigation) {
  const status = useUploaderQueueStatus(labels);
  return (
    <UploaderLayout
      {...props}
      status={status}
      headerAction={<UploaderRefreshAction labels={labels} />}
      stepLabel={props.stepLabel ?? uploaderLabels(labels).completedItems}
      bodyClassName={props.bodyClassName ?? "px-3 pb-3 sm:px-4"}
      footer={
        <UploaderQueueFooter
          labels={labels}
          onViewFiles={onViewFiles}
          onViewImportHistory={onViewImportHistory}
        />
      }
    >
      <UploaderQueueBody
        labels={labels}
        renderFileIcon={renderFileIcon}
        onViewFiles={onViewFiles}
        onViewImportHistory={onViewImportHistory}
      />
    </UploaderLayout>
  );
}
