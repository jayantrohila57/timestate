import { privateFilesAction, routeDocs } from "@timestate/module-private-files";
import { params } from "@timestate/module-private-files/schemas";
import { timestateResponseSchema } from "@timestate/packages-errors";
import { authenticatedProcedure, restRoute, runEnvelope } from "@timestate/packages-rpc";
import { categoryRecord, listCategoriesRecord, taxonomyInputs } from "../schema/category.schema.js";
import { taxonomyService } from "../services/category.service.js";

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
const examples = {
  categoryRecord: { fileId: exampleId, category: "bank_statement" },
  listCategoriesRecord: { items: [{ key: "bank_statement", count: 1 }], uncategorized: 0 },
};
export function categoryRoutes() {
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
    categorySet: authenticatedProcedure
      .meta(
        restRoute(
          "PUT",
          "/files/{id}/category",
          "Categories",
          routeDocs("Set or clear file category", examples.categoryRecord, false),
        ),
      )
      .input(taxonomyInputs.categorySet.clientSchema)
      .output(timestateResponseSchema(categoryRecord))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "privateFiles.categorySet" },
          taxonomyInputs.categorySet,
          input,
          (req) =>
            withEvent("category.assigned")(
              context,
              "set.category",
              params.parse(req.params).id,
              () =>
                taxonomyService.categorySet(
                  context,
                  params.parse(req.params).id,
                  req.body.category,
                ),
            ),
        ),
      ),
  };
}
