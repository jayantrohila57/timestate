import { privateFilesAction, routeDocs } from "@timestate/module-private-files";
import { timestateResponseSchema } from "@timestate/packages-errors";
import { authenticatedProcedure, restRoute, runEnvelope } from "@timestate/packages-rpc";

import {
  batchParams,
  itemParams,
  workflowBatchList,
  workflowBatchRecord,
  workflowFilter,
  workflowInputs,
} from "./import-workflow.schema.js";
import { workflowService } from "./import-workflow.service.js";
import { resumeWorkflowPassword } from "./import-workflow.worker.js";

const id = "00000000-0000-4000-8000-000000000001",
  uploadId = "00000000-0000-4000-8000-000000000002",
  batchId = "00000000-0000-4000-8000-000000000003",
  createdAt = "2026-01-01T00:00:00.000Z";
const sample = workflowBatchRecord.parse({
  id: batchId,
  status: "pending",
  total: 1,
  finished: 0,
  createdAt,
  items: [
    {
      id,
      uploadId,
      fileId: null,
      fileName: "statement.pdf",
      mimeType: "application/pdf",
      status: "waiting_upload",
      stage: "upload",
      attempts: 0,
      reasonCode: null,
      chunkCount: null,
      uploadStatus: "initiated",
      totalBytes: 1024,
      receivedBytes: 0,
      createdAt,
      updatedAt: createdAt,
    },
  ],
});
const processSample = workflowBatchRecord.parse({
  ...sample,
  status: "running",
  processingStarted: true,
  processingStartedAt: createdAt,
  items: sample.items.map((item) => ({
    ...item,
    fileId: "00000000-0000-4000-8000-000000000004",
    folderId: "00000000-0000-4000-8000-000000000005",
    status: "queued",
    stage: "verifying",
    uploadStatus: "completed",
    receivedBytes: item.totalBytes,
  })),
});
const tag = "Library · Import Workflows";
export function workflowRoutes() {
  return {
    importCreate: authenticatedProcedure
      .meta(
        restRoute(
          "POST",
          "/library/imports",
          tag,
          routeDocs(
            "Create import batch with atomic file intents or existing owned upload IDs",
            sample,
            true,
          ),
        ),
      )
      .input(workflowInputs.create.clientSchema)
      .output(timestateResponseSchema(workflowBatchRecord))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "library.importCreate" },
          workflowInputs.create,
          input,
          (req) =>
            privateFilesAction(context, "create.import", undefined, () =>
              workflowService.create(context, req.body),
            ),
        ),
      ),
    importGet: authenticatedProcedure
      .meta(
        restRoute(
          "GET",
          "/library/imports/{id}",
          tag,
          routeDocs("Get import batch and item progress", sample, false),
        ),
      )
      .input(workflowInputs.get.clientSchema)
      .output(timestateResponseSchema(workflowBatchRecord))
      .handler(({ context, input }) =>
        runEnvelope(context, { procedure: "library.importGet" }, workflowInputs.get, input, (req) =>
          privateFilesAction(context, "get.import", batchParams.parse(req.params).id, () =>
            workflowService.get(context, batchParams.parse(req.params).id),
          ),
        ),
      ),
    importList: authenticatedProcedure
      .meta(
        restRoute(
          "GET",
          "/library/imports",
          tag,
          routeDocs(
            "List import batches",
            { items: [sample], total: 1, limit: 10, offset: 0 },
            false,
          ),
        ),
      )
      .input(workflowInputs.list.clientSchema)
      .output(timestateResponseSchema(workflowBatchList))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "library.importList" },
          workflowInputs.list,
          input,
          (req) =>
            privateFilesAction(context, "list.import", undefined, () =>
              workflowService.list(context, workflowFilter.parse(req.query)),
            ),
        ),
      ),
    importProcess: authenticatedProcedure
      .meta(
        restRoute(
          "POST",
          "/library/imports/{id}/process",
          tag,
          routeDocs(
            "Explicitly start processing all verified files in an import batch",
            processSample,
            false,
          ),
        ),
      )
      .input(workflowInputs.process.clientSchema)
      .output(timestateResponseSchema(workflowBatchRecord))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "library.importProcess" },
          workflowInputs.process,
          input,
          (req) =>
            privateFilesAction(context, "start.import", batchParams.parse(req.params).id, () =>
              workflowService.startProcessing(context, batchParams.parse(req.params).id),
            ),
        ),
      ),
    importRetryItem: authenticatedProcedure
      .meta(
        restRoute(
          "POST",
          "/library/imports/{id}/items/{itemId}/retry",
          tag,
          routeDocs("Retry failed or blocked import item", sample, false),
        ),
      )
      .input(workflowInputs.retryItem.clientSchema)
      .output(timestateResponseSchema(workflowBatchRecord))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "library.importRetryItem" },
          workflowInputs.retryItem,
          input,
          (req) =>
            privateFilesAction(
              context,
              "retry.importitem",
              itemParams.parse(req.params).itemId,
              () =>
                workflowService.retryItem(
                  context,
                  itemParams.parse(req.params).id,
                  itemParams.parse(req.params).itemId,
                ),
            ),
        ),
      ),
    importCancelItem: authenticatedProcedure
      .meta(
        restRoute(
          "POST",
          "/library/imports/{id}/items/{itemId}/cancel",
          tag,
          routeDocs("Cancel an import item", sample, false),
        ),
      )
      .input(workflowInputs.cancelItem.clientSchema)
      .output(timestateResponseSchema(workflowBatchRecord))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "library.importCancelItem" },
          workflowInputs.cancelItem,
          input,
          (req) =>
            privateFilesAction(
              context,
              "cancel.importitem",
              itemParams.parse(req.params).itemId,
              () =>
                workflowService.cancel(
                  context,
                  itemParams.parse(req.params).id,
                  itemParams.parse(req.params).itemId,
                ),
            ),
        ),
      ),
    importCancel: authenticatedProcedure
      .meta(
        restRoute(
          "POST",
          "/library/imports/{id}/cancel",
          tag,
          routeDocs("Cancel unfinished import batch items", sample, false),
        ),
      )
      .input(workflowInputs.cancelBatch.clientSchema)
      .output(timestateResponseSchema(workflowBatchRecord))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "library.importCancel" },
          workflowInputs.cancelBatch,
          input,
          (req) =>
            privateFilesAction(context, "cancel.import", batchParams.parse(req.params).id, () =>
              workflowService.cancel(context, batchParams.parse(req.params).id),
            ),
        ),
      ),
    importPassword: authenticatedProcedure
      .meta(
        restRoute(
          "POST",
          "/library/imports/{id}/items/{itemId}/password",
          tag,
          routeDocs("Resume encrypted PDF (supplied password is memory-only)", sample, false),
        ),
      )
      .input(workflowInputs.password.clientSchema)
      .output(timestateResponseSchema(workflowBatchRecord))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "library.importPassword" },
          workflowInputs.password,
          input,
          (req) =>
            privateFilesAction(
              context,
              "unlock.importitem",
              itemParams.parse(req.params).itemId,
              () =>
                resumeWorkflowPassword(
                  context,
                  itemParams.parse(req.params).id,
                  itemParams.parse(req.params).itemId,
                  req.body.password,
                ),
            ),
        ),
      ),
  };
}
