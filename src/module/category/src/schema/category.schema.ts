import { z } from "zod";

import { knownCategories, params } from "@timestate/module-private-files/schemas";
import { rpcProcedureInput } from "@timestate/packages-errors";

export const categories = knownCategories;
export const categorySchema = z.enum(categories);
export const categoryRecord = z.object({ fileId: z.uuid(), category: categorySchema.nullable() });
export const listCategoriesRecord = z.object({
  items: z.array(z.object({ key: categorySchema, count: z.number().int().nonnegative() })),
  uncategorized: z.number().int().nonnegative(),
});
const empty = z.strictObject({});
export const taxonomyInputs = {
  categoriesList: rpcProcedureInput({ body: empty }),
  categoryGet: rpcProcedureInput({ body: empty, params }),
  categorySet: rpcProcedureInput({
    body: z.strictObject({ category: categorySchema.nullable() }),
    params,
  }),
};
export type Category = z.infer<typeof categorySchema>;
