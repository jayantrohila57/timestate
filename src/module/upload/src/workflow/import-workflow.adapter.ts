import type { QueryScope } from "@timestate/feature-query-kit";
import type { z } from "zod";
import type { workflowItemRecord } from "./import-workflow.schema.js";

import { ApiFailure } from "@timestate/feature-query-kit";
import { subscribeNotificationStream } from "@timestate/module-notifications/client";
import { maxInlineBytes } from "@timestate/module-private-files/schemas";

import { uploadCancel, uploadComplete, uploadStage } from "../mutations/contracts.js";
import { uploadGet } from "../queries/contracts.js";
import { chunkMaxBytes } from "../schema/upload.schema.js";
import {
  importCancel,
  importCancelItem,
  importCreate,
  importGet,
  importList,
  importPassword,
  importProcess,
  importRetryItem,
} from "./import-workflow.client.js";
import { createImportInvalidation } from "./import-workflow.invalidation.js";
import { inspectPdfPassword } from "./pdf-password-preflight.js";

const mimeByExt: Record<string, string> = {
  pdf: "application/pdf",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  csv: "text/csv",
  txt: "text/plain",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  tif: "image/tiff",
  tiff: "image/tiff",
  bmp: "image/bmp",
  gif: "image/gif",
};
async function digest(data: ArrayBuffer) {
  return [...new Uint8Array(await crypto.subtle.digest("SHA-256", data))]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}
function encode(data: ArrayBuffer) {
  const bytes = new Uint8Array(data);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 8192)
    binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(binary);
}
const bodyless = (id: string) => ({ query: {}, params: { id }, body: {} });
const itemInput = (id: string, itemId: string) => ({ query: {}, params: { id, itemId }, body: {} });
export const importFileLimits = {
  maxFiles: 20,
  maxFileBytes: maxInlineBytes,
  chunkBytes: chunkMaxBytes,
  accept: Object.keys(mimeByExt)
    .map((ext) => `.${ext}`)
    .join(","),
};
/** Time State transport; the kit owns presentation, drafts and lifecycle, never provider credentials. */
export function createImportWorkflowAdapter(
  scope: QueryScope,
  onChanged: (inboxChanged: boolean) => void = () => {},
) {
  const invalidation = createImportInvalidation(onChanged);
  const getBatch = (id: string, signal: AbortSignal) => importGet.call(scope, bodyless(id), signal);
  const notify = (batch: Awaited<ReturnType<typeof getBatch>>, inboxChanged = true) => {
    invalidation.schedule(inboxChanged);
    return batch;
  };
  async function cancelUploadIfActive(
    item: z.infer<typeof workflowItemRecord>,
    signal: AbortSignal,
  ) {
    if (item.uploadStatus === "initiated" || item.uploadStatus === "uploading") {
      try {
        await uploadCancel.call(scope, bodyless(item.uploadId), signal);
      } catch (error) {
        if (signal.aborted) throw error;
        // A concurrent finalization may win; never delete a finalized file. Read authoritative status.
        const actual = await uploadGet.call(scope, bodyless(item.uploadId), signal);
        if (actual.status === "initiated" || actual.status === "uploading") throw error;
      }
    }
  }
  return {
    inspectFile: (file: File, signal: AbortSignal) => inspectPdfPassword(file, signal),
    async createBatch({
      files,
      idempotencyKey,
      signal,
    }: {
      files: readonly { id: string; file: File }[];
      idempotencyKey: string;
      signal: AbortSignal;
    }) {
      if (files.length < 1 || files.length > importFileLimits.maxFiles)
        throw new ApiFailure("Choose between 1 and 20 files.", "failed", "VALIDATION_FAILED");
      const intents = [];
      for (const { id, file } of files) {
        signal.throwIfAborted();
        const mimeType = mimeByExt[file.name.split(".").at(-1)?.toLowerCase() ?? ""];
        if (!(mimeType && file.size) || file.size > maxInlineBytes)
          throw new ApiFailure(
            "Choose a supported non-empty file up to 10 MiB.",
            "failed",
            "VALIDATION_FAILED",
          );
        intents.push({
          clientFileId: id,
          fileName: file.name,
          mimeType,
          folderId: null,
          totalBytes: file.size,
          sha256Hex: await digest(await file.arrayBuffer()),
        });
      }
      const batch = await importCreate.call(
        scope,
        { query: {}, params: {}, body: { idempotencyKey, files: intents } },
        signal,
      );
      const assignments = Object.fromEntries(
        intents.map((intent) => {
          const item = batch.items.find((entry) => entry.clientFileId === intent.clientFileId);
          if (!item) throw new Error("Import assignment missing");
          return [intent.clientFileId, item.id];
        }),
      );
      return { batch: notify(batch), assignments };
    },
    async transfer({
      batchId,
      item,
      file,
      signal,
      onProgress,
    }: {
      batchId: string;
      item: z.infer<typeof workflowItemRecord>;
      file: File;
      signal: AbortSignal;
      onProgress: (receivedBytes: number) => void;
    }) {
      const current = await uploadGet.call(scope, bodyless(item.uploadId), signal);
      if (
        current.totalBytes !== file.size ||
        current.fileName !== file.name ||
        (current.sha256Hex && current.sha256Hex !== (await digest(await file.arrayBuffer())))
      )
        throw new ApiFailure(
          "Selected file does not match the original upload.",
          "failed",
          "VALIDATION_FAILED",
        );
      onProgress(current.receivedBytes);
      if (current.status === "completed") return notify(await getBatch(batchId, signal), false);
      if (current.status !== "initiated" && current.status !== "uploading")
        throw new ApiFailure("Upload is no longer active.", "failed", "VALIDATION_FAILED");
      for (let offset = current.receivedBytes; offset < file.size; ) {
        signal.throwIfAborted();
        const raw = await file.slice(offset, offset + chunkMaxBytes).arrayBuffer();
        const next = await uploadStage.call(
          scope,
          {
            query: {},
            params: { id: item.uploadId },
            body: { offset, sha256Hex: await digest(raw), contentBase64: encode(raw) },
          },
          signal,
        );
        if (next.receivedBytes <= offset) throw new Error("Upload did not acknowledge progress");
        offset = next.receivedBytes;
        onProgress(offset);
      }
      await uploadComplete.call(scope, bodyless(item.uploadId), signal);
      return notify(await getBatch(batchId, signal), false);
    },
    async listBatches(signal: AbortSignal) {
      const recent = await importList.call(
        scope,
        { query: { limit: 25, offset: 0 }, params: {}, body: {} },
        signal,
      );
      const batches = new Map(recent.items.map((batch) => [batch.id, batch]));
      let cursor: string | undefined;
      const seen = new Set<string>();
      do {
        signal.throwIfAborted();
        const page = await importList.call(
          scope,
          {
            query: { limit: 25, offset: 0, unresolved: "true", ...(cursor ? { cursor } : {}) },
            params: {},
            body: {},
          },
          signal,
        );
        for (const batch of page.items) batches.set(batch.id, batch);
        cursor = page.nextCursor ?? undefined;
        if (cursor) {
          if (seen.has(cursor)) throw new Error("Repeated import cursor");
          seen.add(cursor);
        }
      } while (cursor);
      return [...batches.values()].sort(
        (a, b) => b.createdAt.localeCompare(a.createdAt) || a.id.localeCompare(b.id),
      );
    },
    getBatch,
    async startProcessing(batchId: string, signal: AbortSignal) {
      return notify(await importProcess.call(scope, bodyless(batchId), signal));
    },
    async retryItem(batchId: string, itemId: string, signal: AbortSignal) {
      return notify(await importRetryItem.call(scope, itemInput(batchId, itemId), signal));
    },
    async cancelItem(batchId: string, itemId: string, signal: AbortSignal) {
      const batch = await importCancelItem.call(scope, itemInput(batchId, itemId), signal);
      const item = batch.items.find((entry) => entry.id === itemId);
      if (item?.status === "canceled") await cancelUploadIfActive(item, signal);
      return notify(await getBatch(batchId, signal));
    },
    async cancelBatch(batchId: string, signal: AbortSignal) {
      const batch = await importCancel.call(scope, bodyless(batchId), signal);
      for (const item of batch.items)
        if (item.status === "canceled") await cancelUploadIfActive(item, signal);
      return notify(await getBatch(batchId, signal));
    },
    async submitPassword(batchId: string, itemId: string, password: string, signal: AbortSignal) {
      return notify(
        await importPassword.call(
          scope,
          { query: {}, params: { id: batchId, itemId }, body: { password } },
          signal,
        ),
      );
    },
    subscribe(onChange: () => void, onConnection?: (connected: boolean) => void) {
      const unsubscribe = subscribeNotificationStream(
        scope,
        (event) => {
          if (event.kind === "import.workflow" || event.kind.startsWith("upload.")) onChange();
          if (
            event.kind === "import.workflow" ||
            ["upload.completed", "upload.canceled", "upload.failed"].includes(event.kind)
          )
            invalidation.schedule(event.inboxVisible !== false);
        },
        (status) => onConnection?.(status === "connected"),
      );
      return () => {
        unsubscribe();
        invalidation.clear();
      };
    },
  };
}
