import { privateFilesAction, routeDocs } from "@timestate/module-private-files";
import { params } from "@timestate/module-private-files/schemas";
import { timestateResponseSchema } from "@timestate/packages-errors";
import { authenticatedProcedure, restRoute, runEnvelope } from "@timestate/packages-rpc";

import { fileTagsRecord, listTagsRecord, taxonomyInputs } from "../schema/tag.schema.js";
import { taxonomyService } from "../services/tag.service.js";
import { examples } from "./tag.route-support.js";

export function tagQueryProcedures() {
  return {
    tagsList: authenticatedProcedure
      .meta(
        restRoute(
          "GET",
          "/library/tags",
          "Library · Tags",
          routeDocs("List tags", examples.listTagsRecord, false),
        ),
      )
      .input(taxonomyInputs.tagsList.clientSchema)
      .output(timestateResponseSchema(listTagsRecord))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "library.tagsList" },
          taxonomyInputs.tagsList,
          input,
          () =>
            privateFilesAction(context, "list.tag", undefined, () =>
              taxonomyService.tagsList(context),
            ),
        ),
      ),
    fileTagsGet: authenticatedProcedure
      .meta(
        restRoute(
          "GET",
          "/library/files/{id}/tags",
          "Library · Tags",
          routeDocs("Get file tags", examples.fileTagsRecord, false),
        ),
      )
      .input(taxonomyInputs.fileTagsGet.clientSchema)
      .output(timestateResponseSchema(fileTagsRecord))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "library.fileTagsGet" },
          taxonomyInputs.fileTagsGet,
          input,
          (req) =>
            privateFilesAction(context, "get.filetags", params.parse(req.params).id, () =>
              taxonomyService.fileTagsGet(context, params.parse(req.params).id),
            ),
        ),
      ),
  };
}
