import { routeDocs } from "@timestate/module-private-files";
import { params } from "@timestate/module-private-files/schemas";
import { timestateResponseSchema } from "@timestate/packages-errors";
import { authenticatedProcedure, restRoute, runEnvelope } from "@timestate/packages-rpc";

import { metadataInput, metadataRecord } from "../schema/metadata.schema.js";
import { privateFilesMetadataService } from "../services/metadata.service.js";
import { exampleDate, exampleFile, exampleId, withEvent } from "./metadata.route-support.js";

export function metadataMutationProcedures() {
  return {
    metadataInspect: authenticatedProcedure
      .meta(
        restRoute(
          "POST",
          "/library/files/{id}/metadata/inspect",
          "Library · Metadata",
          routeDocs(
            "Inspect or retry file metadata",
            {
              fileId: exampleId,
              sha256Hex: exampleFile.sha256Hex,
              kind: "pdf",
              status: "inspecting",
              details: null,
              updatedAt: exampleDate,
            },
            false,
          ),
        ),
      )
      .input(metadataInput.clientSchema)
      .output(timestateResponseSchema(metadataRecord))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "library.metadataInspect" },
          metadataInput,
          input,
          (req) =>
            withEvent("metadata.requested")(
              context,
              "inspect.metadata",
              params.parse(req.params).id,
              () => privateFilesMetadataService.inspect(context, params.parse(req.params).id),
            ),
        ),
      ),
  };
}
