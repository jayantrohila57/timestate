import { privateFilesAction, routeDocs } from "@timestate/module-private-files";
import { deletedSchema, params } from "@timestate/module-private-files/schemas";
import { timestateResponseSchema } from "@timestate/packages-errors";
import { authenticatedProcedure, restRoute, runEnvelope } from "@timestate/packages-rpc";
import { fileTagsRecord, listTagsRecord, tagRecord, taxonomyInputs } from "../schema/tag.schema.js";
import { taxonomyService } from "../services/tag.service.js";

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
const exampleTag = { id: exampleId, name: "Tax", createdAt: exampleDate, updatedAt: exampleDate };
const examples = {
  tagRecord: exampleTag,
  listTagsRecord: { items: [exampleTag] },
  fileTagsRecord: { fileId: exampleId, tags: [exampleTag] },
  deletedSchema: { id: exampleId, deleted: true },
};
export function tagRoutes() {
  return {
    tagsList: authenticatedProcedure
      .meta(
        restRoute("GET", "/tags", "Tags", routeDocs("List tags", examples.listTagsRecord, false)),
      )
      .input(taxonomyInputs.tagsList.clientSchema)
      .output(timestateResponseSchema(listTagsRecord))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "privateFiles.tagsList" },
          taxonomyInputs.tagsList,
          input,
          () =>
            privateFilesAction(context, "list.tag", undefined, () =>
              taxonomyService.tagsList(context),
            ),
        ),
      ),
    tagsCreate: authenticatedProcedure
      .meta(restRoute("POST", "/tags", "Tags", routeDocs("Create tag", examples.tagRecord, true)))
      .input(taxonomyInputs.tagsCreate.clientSchema)
      .output(timestateResponseSchema(tagRecord))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "privateFiles.tagsCreate" },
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
          "/tags/{id}",
          "Tags",
          routeDocs("Update tag", examples.tagRecord, false),
        ),
      )
      .input(taxonomyInputs.tagsUpdate.clientSchema)
      .output(timestateResponseSchema(tagRecord))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "privateFiles.tagsUpdate" },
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
          "/tags/{id}",
          "Tags",
          routeDocs("Delete tag and assignments", examples.deletedSchema, false),
        ),
      )
      .input(taxonomyInputs.tagsDelete.clientSchema)
      .output(timestateResponseSchema(deletedSchema))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "privateFiles.tagsDelete" },
          taxonomyInputs.tagsDelete,
          input,
          (req) =>
            withEvent("tag.deleted")(context, "delete.tag", params.parse(req.params).id, () =>
              taxonomyService.tagsDelete(context, params.parse(req.params).id),
            ),
        ),
      ),
    fileTagsGet: authenticatedProcedure
      .meta(
        restRoute(
          "GET",
          "/files/{id}/tags",
          "Tags",
          routeDocs("Get file tags", examples.fileTagsRecord, false),
        ),
      )
      .input(taxonomyInputs.fileTagsGet.clientSchema)
      .output(timestateResponseSchema(fileTagsRecord))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "privateFiles.fileTagsGet" },
          taxonomyInputs.fileTagsGet,
          input,
          (req) =>
            privateFilesAction(context, "get.filetags", params.parse(req.params).id, () =>
              taxonomyService.fileTagsGet(context, params.parse(req.params).id),
            ),
        ),
      ),
    fileTagsSet: authenticatedProcedure
      .meta(
        restRoute(
          "PUT",
          "/files/{id}/tags",
          "Tags",
          routeDocs("Replace file tags", examples.fileTagsRecord, false),
        ),
      )
      .input(taxonomyInputs.fileTagsSet.clientSchema)
      .output(timestateResponseSchema(fileTagsRecord))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "privateFiles.fileTagsSet" },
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
