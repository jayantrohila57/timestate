import type {
  UploaderFeedback,
  UploaderQueueLabelOverrides,
} from "@timestate/feature-uploader-kit";

import { useRef } from "react";
import { useLocale, useTranslations } from "use-intl";

import { deviceDateTimeFormatter, deviceNumberFormatter } from "@timestate/feature-intl";
import { useMutationFeedback } from "@timestate/feature-query-kit";

export function useUploadQueueLabels(): UploaderQueueLabelOverrides {
  const t = useTranslations("Web.uploadQueue"),
    history = useTranslations("Web.importHistory");
  const locale = useLocale();
  const categories = useTranslations("AuthSections.storageCategoryLabels");
  const itemStatus = {
    waiting_upload: history("status.waiting_upload"),
    waiting_processing: history("status.waiting_processing"),
    queued: history("status.queued"),
    running: history("status.running"),
    completed: history("status.completed"),
    failed: history("status.failed"),
    blocked: history("status.blocked"),
    needs_password: history("status.needs_password"),
    canceled: history("status.canceled"),
  };
  return {
    aiActivityLocale: locale,
    resumeFollowing: t("resumeFollowing"),
    optionalPassword: (name) => t("optionalPassword", { name }),
    passwordProvided: t("passwordProvided"),
    inspecting: t("inspecting"),
    fileSelected: t("fileSelected"),
    fileRegistered: t("fileRegistered"),
    encryptionCheck: t("encryptionCheck"),
    encrypted: t("encrypted"),
    unencrypted: t("unencrypted"),
    encryptionUnknown: t("encryptionUnknown"),
    readyToUpload: t("readyToUpload"),
    processingCompleted: t("processingCompleted"),
    selectStep: t("selectStep"),
    uploadStepDescription: t("uploadStepDescription"),
    processStepDescription: t("processStepDescription"),
    summaryStepDescription: t("summaryStepDescription"),
    cardStep: (step) => t("cardStep", { step }),
    processStep: t("processStep"),
    startProcessing: t("startProcessing"),
    continueSummary: t("continueSummary"),
    deferSummary: t("deferSummary"),
    deferSummaryDescription: t("deferSummaryDescription"),
    deferSummaryNotice: (passwordCount, otherCount) =>
      t("deferSummaryNotice", { passwordCount, otherCount }),
    uploading: t("uploading"),
    pendingProcessing: t("pendingProcessing"),
    resumeProcessing: t("resumeProcessing"),
    summary: t("summary"),
    summaryComplete: t("summaryComplete"),
    summaryPending: t("summaryPending"),
    summaryIssues: t("summaryIssues"),
    uploaded: t("uploaded"),
    retryClassification: t("retryClassification"),
    queuedForRetry: t("queuedForRetry"),
    duplicateReused: t("duplicateReused"),
    duplicateIndexReused: t("duplicateIndexReused"),
    duplicates: t("duplicates"),
    processed: t("processed"),
    classified: t("classified"),
    organized: t("organized"),
    classificationReview: t("classificationReview"),
    categoryLabel: (key) => (categories.has(key) ? categories(key) : key),
    pendingPassword: t("pendingPassword"),
    pendingUpload: t("pendingUpload"),
    canceled: t("canceled"),
    failed: t("failed"),
    doneAction: t("doneAction"),
    uploadMore: t("uploadMore"),
    viewFiles: t("viewFiles"),
    viewImportHistory: t("viewImportHistory"),
    lastUpdate: t("lastUpdate"),
    lastRefresh: t("lastRefresh"),
    refreshFailed: t("refreshFailed"),
    skipped: t("skipped"),
    attempt: (count) => t("attempt", { count }),
    attentionCount: (count) => t("attentionCount", { count }),
    encryptedCount: (count) => t("encryptedCount", { count }),
    formatDuration: (milliseconds) => {
      const format = deviceNumberFormatter(locale, {
        style: "unit",
        unit: "second",
        unitDisplay: "narrow",
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      });
      return milliseconds > 0 && milliseconds < 50
        ? `<${format.format(0.1)}`
        : format.format(milliseconds / 1000);
    },
    formatTime: (time) =>
      deviceDateTimeFormatter(locale, { dateStyle: "short", timeStyle: "medium" }).format(
        new Date(time),
      ),
    journalStep: (substep, stage) => {
      const names = {
        registration: t("journalRegistration"),
        object_read_checksum: t("journalChecksum"),
        inspect_document: t("journalInspect"),
        extract_text: t("journalExtract"),
        embed_chunks: t("journalEmbed"),
        save_index: t("journalSave"),
        classify_document: t("journalClassify"),
        organize_file: t("journalOrganize"),
      } as Record<string, string>;
      return (substep && names[substep]) || history(`stage.${stage}`);
    },
    journalStatus: {
      running: itemStatus.running,
      completed: itemStatus.completed,
      failed: itemStatus.failed,
      blocked: itemStatus.blocked,
      needs_password: itemStatus.needs_password,
      canceled: itemStatus.canceled,
      skipped: t("skipped"),
    },
    addFiles: t("addFiles"),
    chooseFiles: t("chooseFiles"),
    dropFiles: t("dropFiles"),
    fileLimits: (count, size) => t("fileLimits", { count, size }),
    selectedFiles: t("selectedFiles"),
    removeFile: (name) => t("removeFile", { name }),
    start: t("start"),
    preparing: t("preparing"),
    history: t("history"),
    loading: t("loading"),
    empty: t("empty"),
    disconnected: t("disconnected"),
    refresh: t("refresh"),
    cancel: t("cancel"),
    cancelBatch: t("cancelBatch"),
    retry: t("retry"),
    resume: t("resume"),
    password: t("password"),
    passwordRequired: t("passwordRequired"),
    verificationStored: t("verificationStored"),
    verificationStoredDescription: t("verificationStoredDescription"),
    passwordRequiredDescription: t("passwordRequiredDescription"),
    providePasswordLater: t("providePasswordLater"),
    passwordDeferred: t("passwordDeferred"),
    passwordDeferredDescription: t("passwordDeferredDescription"),
    passwordInvalid: t("passwordInvalid"),
    unlock: t("unlock"),
    working: t("working"),
    done: t("done"),
    ready: t("ready"),
    transferFailed: t("transferFailed"),
    unknownIssue: t("unknownIssue"),
    actionFailed: t("actionFailed"),
    startFailed: t("startFailed"),
    resumeMismatch: t("resumeMismatch"),
    completedItems: (finished, total) => t("completedItems", { finished, total }),
    batchTitle: (total) => t("batchTitle", { total }),
    uploadBytes: (received, total) => t("uploadBytes", { received, total }),
    indexedChunks: (count) => t("indexedChunks", { count }),
    chunkNumber: (number) => t("chunkNumber", { number }),
    chunkPage: (page) => t("chunkPage", { page }),
    chunkRows: (start, end) => t("chunkRows", { start, end }),
    moreChunks: (count) => t("moreChunks", { count }),
    stage: {
      upload: history("stage.upload"),
      verifying: history("stage.verifying"),
      metadata: history("stage.metadata"),
      extracting: history("stage.extracting"),
      indexing: history("stage.indexing"),
    },
    itemStatus,
    batchStatus: {
      pending: history("status.pending"),
      waiting_processing: itemStatus.waiting_processing,
      running: itemStatus.running,
      completed: itemStatus.completed,
      partial: history("status.partial"),
      failed: itemStatus.failed,
      blocked: itemStatus.blocked,
      needs_password: itemStatus.needs_password,
      canceled: itemStatus.canceled,
    },
    issue: {
      empty_file: t("empty_file"),
      file_too_large: t("file_too_large"),
      file_type: t("file_type"),
      too_many_files: t("too_many_files"),
    },
    reason: (code) =>
      history.has(`reason.${code}`) ? history(`reason.${code}`) : history("reason.unknown"),
  };
}

/** Pure localized copy: only fully completed processing receives a success title. */
export function formatUploadQueueFeedback(
  event: UploaderFeedback,
  labels: UploaderQueueLabelOverrides,
) {
  const passwordRequired =
    event.kind === "fileIssue" &&
    ["PASSWORD_REQUIRED", "needs_password"].includes(event.reason ?? "");
  const action =
    {
      start: labels.start,
      process: labels.startProcessing,
      retry: labels.retry,
      resume: labels.resume,
      cancelItem: labels.cancel,
      cancelBatch: labels.cancelBatch,
      password: labels.unlock,
      refresh: labels.refresh,
      history: labels.history,
      removed: labels.removeFile?.(event.name ?? ""),
      deferred: labels.passwordDeferred,
      uploadComplete: labels.uploaded,
      processingComplete:
        event.outcome === "success"
          ? labels.processingCompleted
          : event.outcome === "attention"
            ? labels.pendingProcessing
            : labels.summaryIssues,
      fileIssue: passwordRequired
        ? labels.passwordRequired
        : event.outcome === "attention"
          ? labels.classificationReview
          : labels.failed,
      selectionIssue: labels.failed,
    }[event.kind] ?? "";
  const subject = event.name && event.kind !== "removed" ? `${action} · ${event.name}` : action;
  const reasons: Record<string, string | undefined> = {
    transfer_failed: labels.transferFailed,
    resume_mismatch: labels.resumeMismatch,
    action_failed: labels.actionFailed,
    refresh_failed: labels.refreshFailed,
    start_failed: labels.startFailed,
    password_invalid: labels.passwordInvalid,
    PASSWORD_INVALID: labels.passwordInvalid,
    needs_password: labels.passwordRequired,
  };
  const outcome = event.outcome ?? "failed";
  let message = `${subject}: ${labels.done}`;
  if (event.kind === "uploadComplete" || event.kind === "processingComplete")
    message = `${action} · ${labels.completedItems?.(event.count ?? 0, event.total ?? 0)}`;
  else if (passwordRequired) message = `${subject}: ${labels.passwordRequiredDescription}`;
  else if (event.kind === "deferred") message = `${subject}: ${labels.passwordDeferredDescription}`;
  else if (event.kind === "selectionIssue" && (event.count ?? 0) > 1)
    message = `${subject}: ${labels.attentionCount?.(event.count ?? 0)}`;
  else if (outcome !== "success")
    message = `${subject}: ${
      outcome === "aborted"
        ? labels.canceled
        : (
            event.reason &&
              (reasons[event.reason] ??
                labels.issue?.[event.reason as keyof NonNullable<typeof labels.issue>] ??
                labels.reason?.(event.reason))
          ) || labels.actionFailed
    }`;
  else if (event.reason === "upload_verified") message = `${subject}: ${labels.verificationStored}`;
  else if (event.kind === "process" || event.kind === "retry" || event.kind === "password")
    message = `${subject}: ${labels.itemStatus?.queued}`;
  else if (event.kind === "start") message = `${subject}: ${labels.fileRegistered}`;
  else if (event.kind === "cancelItem" || event.kind === "cancelBatch")
    message = `${subject}: ${labels.canceled}`;
  return { subject, message, outcome };
}

/** Transient feedback shares the shell toast system; no durable inbox writes. */
export function useUploadQueueFeedback() {
  const feedback = useMutationFeedback(),
    labels = useUploadQueueLabels();
  const ids = useRef(new Map<string, number>());
  return (event: UploaderFeedback) => {
    const { subject, message, outcome } = formatUploadQueueFeedback(event, labels);
    if (event.phase === "begin") {
      ids.current.set(event.key, feedback.begin(subject, `${subject}: ${labels.working}`));
      return;
    }
    const id = event.phase === "finish" ? ids.current.get(event.key) : undefined;
    ids.current.delete(event.key);
    feedback.finish(
      id ?? feedback.begin(subject),
      outcome === "aborted" || outcome === "attention" ? "failed" : outcome,
      message,
    );
  };
}
