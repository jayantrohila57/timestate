import { privateFilesAction, routeDocs } from "@timestate/module-private-files";
import { params } from "@timestate/module-private-files/schemas";
import { timestateResponseSchema } from "@timestate/packages-errors";
import { authenticatedProcedure, restRoute, runEnvelope } from "@timestate/packages-rpc";

import { metadataInput, metadataRecord } from "../schema/metadata.schema.js";
import { privateFilesMetadataService } from "../services/metadata.service.js";
import { exampleFile, exampleId } from "./metadata.route-support.js";

export function metadataQueryProcedures() {
  return {
    metadataGet: authenticatedProcedure
      .meta(
        restRoute(
          "GET",
          "/files/{id}/metadata",
          "Metadata",
          routeDocs(
            "Get file metadata",
            {
              fileId: exampleId,
              sha256Hex: exampleFile.sha256Hex,
              kind: "pdf",
              status: "not_inspected",
              details: null,
              updatedAt: null,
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
          { procedure: "privateFiles.metadataGet" },
          metadataInput,
          input,
          (req) =>
            privateFilesAction(context, "get.metadata", params.parse(req.params).id, () =>
              privateFilesMetadataService.get(context, params.parse(req.params).id),
            ),
        ),
      ),
  };
}
