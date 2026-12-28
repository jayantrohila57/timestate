import { privateFilesAction, routeDocs } from "@timestate/module-private-files";
import { params } from "@timestate/module-private-files/schemas";
import { timestateResponseSchema } from "@timestate/packages-errors";
import { authenticatedProcedure, restRoute, runEnvelope } from "@timestate/packages-rpc";

import { categoryRecord, listCategoriesRecord, taxonomyInputs } from "../schema/category.schema.js";
import { taxonomyService } from "../services/category.service.js";
import { examples } from "./category.route-support.js";

export function categoryQueryProcedures() {
  return {
    categoriesList: authenticatedProcedure
      .meta(
        restRoute(
          "GET",
          "/categories",
          "Categories",
          routeDocs("List categories", examples.listCategoriesRecord, false),
        ),
      )
      .input(taxonomyInputs.categoriesList.clientSchema)
      .output(timestateResponseSchema(listCategoriesRecord))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "privateFiles.categoriesList" },
          taxonomyInputs.categoriesList,
          input,
          () =>
            privateFilesAction(context, "list.category", undefined, () =>
              taxonomyService.categoriesList(context),
            ),
        ),
      ),
    categoryGet: authenticatedProcedure
      .meta(
        restRoute(
          "GET",
          "/files/{id}/category",
          "Categories",
          routeDocs("Get file category", examples.categoryRecord, false),
        ),
      )
      .input(taxonomyInputs.categoryGet.clientSchema)
      .output(timestateResponseSchema(categoryRecord))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "privateFiles.categoryGet" },
          taxonomyInputs.categoryGet,
          input,
          (req) =>
            privateFilesAction(context, "get.category", params.parse(req.params).id, () =>
              taxonomyService.categoryGet(context, params.parse(req.params).id),
            ),
        ),
      ),
  };
}
