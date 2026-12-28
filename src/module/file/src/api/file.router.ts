import { privateFilesAction, routeDocs } from "@timestate/module-private-files";
import { timestateResponseSchema } from "@timestate/packages-errors";
import { authenticatedProcedure, restRoute, runEnvelope } from "@timestate/packages-rpc";
import {
  deletedSchema,
  downloadSchema,
  fileFilter,
  fileListSchema,
  fileRecordSchema,
  inputs,
  params,
} from "../schema/file.schema.js";
import { privateFilesService } from "../services/file.service.js";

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
const exampleFile = {
  id: exampleId,
  ownerId: "example-owner",
  fileName: "statement.txt",
  mimeType: "text/plain",
  folderId: null,
  sizeBytes: 3,
  sha256Hex: "a".repeat(64),
  createdAt: exampleDate,
  updatedAt: exampleDate,
};
const examples = {
  fileRecordSchema: exampleFile,
  fileListSchema: {
    items: [
      { ...exampleFile, kind: "txt", category: null, tags: [], inspectionStatus: "not_inspected" },
    ],
    total: 1,
    limit: 25,
    offset: 0,
  },
  deletedSchema: { id: exampleId, deleted: true },
  downloadSchema: { file: exampleFile, contentBase64: "YWJj" },
};
export function fileRoutes() {
  return {
    fileUpload: authenticatedProcedure
      .meta(
        restRoute(
          "POST",
          "/files/upload",
          "Files",
          routeDocs("Upload file", examples.fileRecordSchema, true),
        ),
      )
      .input(inputs.fileUpload.clientSchema)
      .output(timestateResponseSchema(fileRecordSchema))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "privateFiles.fileUpload" },
          inputs.fileUpload,
          input,
          (req) =>
            withEvent("file.uploaded")(context, "upload.file", undefined, () =>
              privateFilesService.uploadFile(context, req.body),
            ),
        ),
      ),
    fileList: authenticatedProcedure
      .meta(
        restRoute(
          "GET",
          "/files",
          "Files",
          routeDocs("List files", examples.fileListSchema, false),
        ),
      )
      .input(inputs.fileList.clientSchema)
      .output(timestateResponseSchema(fileListSchema))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "privateFiles.fileList" },
          inputs.fileList,
          input,
          (req) =>
            privateFilesAction(context, "list.file", undefined, () =>
              privateFilesService.listFiles(context, fileFilter.parse(req.query)),
            ),
        ),
      ),
    fileGet: authenticatedProcedure
      .meta(
        restRoute(
          "GET",
          "/files/{id}",
          "Files",
          routeDocs("Get file", examples.fileRecordSchema, false),
        ),
      )
      .input(inputs.fileGet.clientSchema)
      .output(timestateResponseSchema(fileRecordSchema))
      .handler(({ context, input }) =>
        runEnvelope(context, { procedure: "privateFiles.fileGet" }, inputs.fileGet, input, (req) =>
          privateFilesAction(context, "get.file", params.parse(req.params).id, () =>
            privateFilesService.getFile(context, params.parse(req.params).id),
          ),
        ),
      ),
    fileUpdate: authenticatedProcedure
      .meta(
        restRoute(
          "PATCH",
          "/files/{id}",
          "Files",
          routeDocs("Update file", examples.fileRecordSchema, false),
        ),
      )
      .input(inputs.fileUpdate.clientSchema)
      .output(timestateResponseSchema(fileRecordSchema))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "privateFiles.fileUpdate" },
          inputs.fileUpdate,
          input,
          (req) =>
            withEvent("file.updated")(context, "update.file", params.parse(req.params).id, () =>
              privateFilesService.updateFile(context, params.parse(req.params).id, req.body),
            ),
        ),
      ),
    fileDelete: authenticatedProcedure
      .meta(
        restRoute(
          "DELETE",
          "/files/{id}",
          "Files",
          routeDocs("Delete file", examples.deletedSchema, false),
        ),
      )
      .input(inputs.fileDelete.clientSchema)
      .output(timestateResponseSchema(deletedSchema))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "privateFiles.fileDelete" },
          inputs.fileDelete,
          input,
          (req) =>
            withEvent("file.deleted")(context, "delete.file", params.parse(req.params).id, () =>
              privateFilesService.deleteFile(context, params.parse(req.params).id),
            ),
        ),
      ),
    fileDownload: authenticatedProcedure
      .meta(
        restRoute(
          "GET",
          "/files/{id}/download",
          "Files",
          routeDocs("Download file", examples.downloadSchema, false),
        ),
      )
      .input(inputs.fileDownload.clientSchema)
      .output(timestateResponseSchema(downloadSchema))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "privateFiles.fileDownload" },
          inputs.fileDownload,
          input,
          (req) =>
            privateFilesAction(context, "download.file", params.parse(req.params).id, () =>
              privateFilesService.downloadFile(context, params.parse(req.params).id),
            ),
        ),
      ),
  };
}
