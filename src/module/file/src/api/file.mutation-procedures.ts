import { routeDocs } from "@timestate/module-private-files";
import { timestateResponseSchema } from "@timestate/packages-errors";
import { authenticatedProcedure, restRoute, runEnvelope } from "@timestate/packages-rpc";

import { deletedSchema, fileRecordSchema, inputs, params } from "../schema/file.schema.js";
import { privateFilesService } from "../services/file.service.js";
import { examples, withEvent } from "./file.route-support.js";

export function fileMutationProcedures() {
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
  };
}
