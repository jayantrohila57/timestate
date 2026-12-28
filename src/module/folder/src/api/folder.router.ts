import { privateFilesAction, routeDocs } from "@timestate/module-private-files";
import { timestateResponseSchema } from "@timestate/packages-errors";
import { authenticatedProcedure, restRoute, runEnvelope } from "@timestate/packages-rpc";
import {
  deletedSchema,
  filter,
  folderListSchema,
  folderRecordSchema,
  inputs,
  params,
} from "../schema/folder.schema.js";
import { privateFilesService } from "../services/folder.service.js";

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
const exampleFolder = {
  id: exampleId,
  ownerId: "example-owner",
  name: "Statements",
  parentId: null,
  createdAt: exampleDate,
  updatedAt: exampleDate,
};
const examples = {
  folderRecordSchema: exampleFolder,
  folderListSchema: { items: [exampleFolder], total: 1, limit: 25, offset: 0 },
  deletedSchema: { id: exampleId, deleted: true },
};
export function folderRoutes() {
  return {
    folderCreate: authenticatedProcedure
      .meta(
        restRoute(
          "POST",
          "/folders",
          "Folders",
          routeDocs("Create folder", examples.folderRecordSchema, true),
        ),
      )
      .input(inputs.folderCreate.clientSchema)
      .output(timestateResponseSchema(folderRecordSchema))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "privateFiles.folderCreate" },
          inputs.folderCreate,
          input,
          (req) =>
            withEvent("folder.created")(context, "create.folder", undefined, () =>
              privateFilesService.createFolder(context, req.body),
            ),
        ),
      ),
    folderList: authenticatedProcedure
      .meta(
        restRoute(
          "GET",
          "/folders",
          "Folders",
          routeDocs("List folders", examples.folderListSchema, false),
        ),
      )
      .input(inputs.folderList.clientSchema)
      .output(timestateResponseSchema(folderListSchema))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "privateFiles.folderList" },
          inputs.folderList,
          input,
          (req) =>
            privateFilesAction(context, "list.folder", undefined, () =>
              privateFilesService.listFolders(context, filter.parse(req.query)),
            ),
        ),
      ),
    folderGet: authenticatedProcedure
      .meta(
        restRoute(
          "GET",
          "/folders/{id}",
          "Folders",
          routeDocs("Get folder", examples.folderRecordSchema, false),
        ),
      )
      .input(inputs.folderGet.clientSchema)
      .output(timestateResponseSchema(folderRecordSchema))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "privateFiles.folderGet" },
          inputs.folderGet,
          input,
          (req) =>
            privateFilesAction(context, "get.folder", params.parse(req.params).id, () =>
              privateFilesService.getFolder(context, params.parse(req.params).id),
            ),
        ),
      ),
    folderUpdate: authenticatedProcedure
      .meta(
        restRoute(
          "PATCH",
          "/folders/{id}",
          "Folders",
          routeDocs("Update folder", examples.folderRecordSchema, false),
        ),
      )
      .input(inputs.folderUpdate.clientSchema)
      .output(timestateResponseSchema(folderRecordSchema))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "privateFiles.folderUpdate" },
          inputs.folderUpdate,
          input,
          (req) =>
            withEvent("folder.updated")(context, "update.folder", params.parse(req.params).id, () =>
              privateFilesService.updateFolder(context, params.parse(req.params).id, req.body),
            ),
        ),
      ),
    folderDelete: authenticatedProcedure
      .meta(
        restRoute(
          "DELETE",
          "/folders/{id}",
          "Folders",
          routeDocs("Delete empty folder", examples.deletedSchema, false),
        ),
      )
      .input(inputs.folderDelete.clientSchema)
      .output(timestateResponseSchema(deletedSchema))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "privateFiles.folderDelete" },
          inputs.folderDelete,
          input,
          (req) =>
            withEvent("folder.deleted")(context, "delete.folder", params.parse(req.params).id, () =>
              privateFilesService.deleteFolder(context, params.parse(req.params).id),
            ),
        ),
      ),
  };
}
