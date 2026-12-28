import { routeDocs } from "@timestate/module-private-files";
import { params } from "@timestate/module-private-files/schemas";
import { timestateResponseSchema } from "@timestate/packages-errors";
import { authenticatedProcedure, restRoute, runEnvelope } from "@timestate/packages-rpc";

import { uploadInputs, uploadRecord } from "../schema/upload.schema.js";
import { uploadService } from "../services/upload.service.js";
import { examples, withEvent } from "./upload.route-support.js";

export function uploadMutationProcedures() {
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
  };
}
