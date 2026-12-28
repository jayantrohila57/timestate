import { privateFilesAction, routeDocs } from "@timestate/module-private-files";
import { params } from "@timestate/module-private-files/schemas";
import { timestateResponseSchema } from "@timestate/packages-errors";
import { authenticatedProcedure, restRoute, runEnvelope } from "@timestate/packages-rpc";

import { uploadFilter, uploadInputs, uploadList, uploadRecord } from "../schema/upload.schema.js";
import { uploadService } from "../services/upload.service.js";
import { examples } from "./upload.route-support.js";

export function uploadQueryProcedures() {
  return {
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
