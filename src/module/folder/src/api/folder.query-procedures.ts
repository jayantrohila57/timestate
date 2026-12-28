import { privateFilesAction, routeDocs } from "@timestate/module-private-files";
import { timestateResponseSchema } from "@timestate/packages-errors";
import { authenticatedProcedure, restRoute, runEnvelope } from "@timestate/packages-rpc";

import {
  filter,
  folderListSchema,
  folderRecordSchema,
  inputs,
  params,
} from "../schema/folder.schema.js";
import { privateFilesService } from "../services/folder.service.js";
import { examples } from "./folder.route-support.js";

export function folderQueryProcedures() {
  return {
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
  };
}
