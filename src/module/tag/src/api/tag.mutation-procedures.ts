import { routeDocs } from "@timestate/module-private-files";
import { deletedSchema, params } from "@timestate/module-private-files/schemas";
import { timestateResponseSchema } from "@timestate/packages-errors";
import { authenticatedProcedure, restRoute, runEnvelope } from "@timestate/packages-rpc";

import { fileTagsRecord, tagRecord, taxonomyInputs } from "../schema/tag.schema.js";
import { taxonomyService } from "../services/tag.service.js";
import { examples, withEvent } from "./tag.route-support.js";

export function tagMutationProcedures() {
  return {
    tagsCreate: authenticatedProcedure
      .meta(
        restRoute(
          "POST",
          "/library/tags",
          "Library · Tags",
          routeDocs("Create tag", examples.tagRecord, true),
        ),
      )
      .input(taxonomyInputs.tagsCreate.clientSchema)
      .output(timestateResponseSchema(tagRecord))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "library.tagsCreate" },
          taxonomyInputs.tagsCreate,
          input,
          (req) =>
            withEvent("tag.created")(context, "create.tag", undefined, () =>
              taxonomyService.tagsCreate(context, req.body.name),
            ),
        ),
      ),
    tagsUpdate: authenticatedProcedure
      .meta(
        restRoute(
          "PATCH",
          "/library/tags/{id}",
          "Library · Tags",
          routeDocs("Update tag", examples.tagRecord, false),
        ),
      )
      .input(taxonomyInputs.tagsUpdate.clientSchema)
      .output(timestateResponseSchema(tagRecord))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "library.tagsUpdate" },
          taxonomyInputs.tagsUpdate,
          input,
          (req) =>
            withEvent("tag.updated")(context, "update.tag", params.parse(req.params).id, () =>
              taxonomyService.tagsUpdate(context, params.parse(req.params).id, req.body.name),
            ),
        ),
      ),
    tagsDelete: authenticatedProcedure
      .meta(
        restRoute(
          "DELETE",
          "/library/tags/{id}",
          "Library · Tags",
          routeDocs("Delete tag and assignments", examples.deletedSchema, false),
        ),
      )
      .input(taxonomyInputs.tagsDelete.clientSchema)
      .output(timestateResponseSchema(deletedSchema))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "library.tagsDelete" },
          taxonomyInputs.tagsDelete,
          input,
          (req) =>
            withEvent("tag.deleted")(context, "delete.tag", params.parse(req.params).id, () =>
              taxonomyService.tagsDelete(context, params.parse(req.params).id),
            ),
        ),
      ),
    fileTagsSet: authenticatedProcedure
      .meta(
        restRoute(
          "PUT",
          "/library/files/{id}/tags",
          "Library · Tags",
          routeDocs("Replace file tags", examples.fileTagsRecord, false),
        ),
      )
      .input(taxonomyInputs.fileTagsSet.clientSchema)
      .output(timestateResponseSchema(fileTagsRecord))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "library.fileTagsSet" },
          taxonomyInputs.fileTagsSet,
          input,
          (req) =>
            withEvent("filetags.assigned")(
              context,
              "set.filetags",
              params.parse(req.params).id,
              () =>
                taxonomyService.fileTagsSet(context, params.parse(req.params).id, req.body.tagIds),
            ),
        ),
      ),
  };
}
