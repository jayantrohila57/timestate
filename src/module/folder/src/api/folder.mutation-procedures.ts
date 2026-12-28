import { routeDocs } from "@timestate/module-private-files";
import { timestateResponseSchema } from "@timestate/packages-errors";
import { authenticatedProcedure, restRoute, runEnvelope } from "@timestate/packages-rpc";

import { deletedSchema, folderRecordSchema, inputs, params } from "../schema/folder.schema.js";
import { privateFilesService } from "../services/folder.service.js";
import { examples, withEvent } from "./folder.route-support.js";

export function folderMutationProcedures() {
  return {
    folderCreate: authenticatedProcedure
      .meta(
        restRoute(
          "POST",
          "/library/folders",
          "Library · Folders",
          routeDocs("Create folder", examples.folderRecordSchema, true),
        ),
      )
      .input(inputs.folderCreate.clientSchema)
      .output(timestateResponseSchema(folderRecordSchema))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "library.folderCreate" },
          inputs.folderCreate,
          input,
          (req) =>
            withEvent("folder.created")(context, "create.folder", undefined, () =>
              privateFilesService.createFolder(context, req.body),
            ),
        ),
      ),
    folderUpdate: authenticatedProcedure
      .meta(
        restRoute(
          "PATCH",
          "/library/folders/{id}",
          "Library · Folders",
          routeDocs("Update folder", examples.folderRecordSchema, false),
        ),
      )
      .input(inputs.folderUpdate.clientSchema)
      .output(timestateResponseSchema(folderRecordSchema))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "library.folderUpdate" },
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
          "/library/folders/{id}",
          "Library · Folders",
          routeDocs("Delete empty folder", examples.deletedSchema, false),
        ),
      )
      .input(inputs.folderDelete.clientSchema)
      .output(timestateResponseSchema(deletedSchema))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "library.folderDelete" },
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
