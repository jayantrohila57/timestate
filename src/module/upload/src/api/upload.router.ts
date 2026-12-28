import { privateFilesAction, routeDocs } from "@timestate/module-private-files";
import { params } from "@timestate/module-private-files/schemas";
import { timestateResponseSchema } from "@timestate/packages-errors";
import { authenticatedProcedure, restRoute, runEnvelope } from "@timestate/packages-rpc";
import { uploadFilter, uploadInputs, uploadList, uploadRecord } from "../schema/upload.schema.js";
import { uploadService } from "../services/upload.service.js";

const withEvent =
  (eventId: string) =>
  <T>(
    ctx: Parameters<typeof privateFilesAction<T>>[0],
    action: string,
    id: string | undefined,
    execute: () => Promise<import("@timestate/packages-errors").TimestateResponse<T>>,
  ) =>
    privateFilesAction(ctx, action, id, execute, eventId);
const exampleId = "00000000-0000-4000-8000-000000000001";
const exampleDate = "2026-01-01T00:00:00.000Z";
const exampleUpload = {
  id: exampleId,
  fileName: "statement.txt",
  mimeType: "text/plain",
  folderId: null,
  fileId: null,
  totalBytes: 3,
  receivedBytes: 0,
  percentage: 0,
  status: "initiated",
  sha256Hex: null,
  errorCode: null,
  createdAt: exampleDate,
  updatedAt: exampleDate,
};
const examples = {
  uploadRecord: exampleUpload,
  uploadList: { items: [exampleUpload], total: 1, limit: 25, offset: 0 },
};
export function uploadRoutes() {
  return {
    uploadInitiate: authenticatedProcedure
      .meta(
        restRoute(
          "POST",
          "/uploads",
          "Uploads",
          routeDocs("Initiate upload", examples.uploadRecord, true),
        ),
      )
      .input(uploadInputs.initiate.clientSchema)
      .output(timestateResponseSchema(uploadRecord))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "privateFiles.uploadInitiate" },
          uploadInputs.initiate,
          input,
          (req) =>
            withEvent("upload.initiated")(context, "initiate.upload", undefined, () =>
              uploadService.initiate(context, req.body),
            ),
        ),
      ),
    uploadStage: authenticatedProcedure
      .meta(
        restRoute(
          "POST",
          "/uploads/{id}/chunks",
          "Uploads",
          routeDocs("Stage upload chunk", examples.uploadRecord, false),
        ),
      )
      .input(uploadInputs.stage.clientSchema)
      .output(timestateResponseSchema(uploadRecord))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "privateFiles.uploadStage" },
          uploadInputs.stage,
          input,
          (req) =>
            withEvent("upload.staged")(context, "stage.upload", params.parse(req.params).id, () =>
              uploadService.stage(context, params.parse(req.params).id, req.body),
            ),
        ),
      ),
    uploadComplete: authenticatedProcedure
      .meta(
        restRoute(
          "POST",
          "/uploads/{id}/complete",
          "Uploads",
          routeDocs("Complete upload", examples.uploadRecord, false),
        ),
      )
      .input(uploadInputs.complete.clientSchema)
      .output(timestateResponseSchema(uploadRecord))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "privateFiles.uploadComplete" },
          uploadInputs.complete,
          input,
          (req) =>
            withEvent("upload.completed")(
              context,
              "complete.upload",
              params.parse(req.params).id,
              () => uploadService.complete(context, params.parse(req.params).id),
            ),
        ),
      ),
    uploadCancel: authenticatedProcedure
      .meta(
        restRoute(
          "POST",
          "/uploads/{id}/cancel",
          "Uploads",
          routeDocs("Cancel upload", examples.uploadRecord, false),
        ),
      )
      .input(uploadInputs.cancel.clientSchema)
      .output(timestateResponseSchema(uploadRecord))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "privateFiles.uploadCancel" },
          uploadInputs.cancel,
          input,
          (req) =>
            withEvent("upload.canceled")(
              context,
              "cancel.upload",
              params.parse(req.params).id,
              () => uploadService.cancel(context, params.parse(req.params).id),
            ),
        ),
      ),
    uploadGet: authenticatedProcedure
      .meta(
        restRoute(
          "GET",
          "/uploads/{id}",
          "Uploads",
          routeDocs("Get upload progress", examples.uploadRecord, false),
        ),
      )
      .input(uploadInputs.get.clientSchema)
      .output(timestateResponseSchema(uploadRecord))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "privateFiles.uploadGet" },
          uploadInputs.get,
          input,
          (req) =>
            privateFilesAction(context, "get.upload", params.parse(req.params).id, () =>
              uploadService.get(context, params.parse(req.params).id),
            ),
        ),
      ),
    uploadList: authenticatedProcedure
      .meta(
        restRoute(
          "GET",
          "/uploads",
          "Uploads",
          routeDocs("List uploads", examples.uploadList, false),
        ),
      )
      .input(uploadInputs.list.clientSchema)
      .output(timestateResponseSchema(uploadList))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "privateFiles.uploadList" },
          uploadInputs.list,
          input,
          (req) =>
            privateFilesAction(context, "list.upload", undefined, () =>
              uploadService.list(context, uploadFilter.parse(req.query)),
            ),
        ),
      ),
  };
}
