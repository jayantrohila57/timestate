import { routeDocs } from "@timestate/module-private-files";
import { params } from "@timestate/module-private-files/schemas";
import { timestateResponseSchema } from "@timestate/packages-errors";
import { authenticatedProcedure, restRoute, runEnvelope } from "@timestate/packages-rpc";

import { categoryRecord, taxonomyInputs } from "../schema/category.schema.js";
import { taxonomyService } from "../services/category.service.js";
import { examples, withEvent } from "./category.route-support.js";

export function categoryMutationProcedures() {
  return {
    categorySet: authenticatedProcedure
      .meta(
        restRoute(
          "PUT",
          "/library/files/{id}/category",
          "Library · Categories",
          routeDocs("Set or clear file category", examples.categoryRecord, false),
        ),
      )
      .input(taxonomyInputs.categorySet.clientSchema)
      .output(timestateResponseSchema(categoryRecord))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "library.categorySet" },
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
