import { asc, eq } from "drizzle-orm";
import { z } from "zod";

import { financeCatalogSchema } from "@timestate/packages/config/url-registry";
import { schema } from "@timestate/packages/db";
import {
  failed,
  rpcProcedureInput,
  success,
  timestateResponseSchema,
} from "@timestate/packages/errors";
import { authenticatedProcedure, rpcBase, runEnvelope } from "@timestate/packages/rpc";

const inputs = rpcProcedureInput({ body: z.strictObject({}) });
export function createFinanceRouter() {
  return rpcBase.router({
    catalog: authenticatedProcedure
      .input(inputs.clientSchema)
      .output(timestateResponseSchema(financeCatalogSchema))
      .handler(({ context, input }) =>
        runEnvelope(context, { procedure: "finance.catalog" }, inputs, input, async () => {
          if (!context.user) return failed("Authentication required", { code: "UNAUTHORIZED" });
          const { financialDomain, financialCategory } = schema;
          const db = context.database.db;
          const [domains, categories] = await Promise.all([
            db
              .select()
              .from(financialDomain)
              .where(eq(financialDomain.enabled, true))
              .orderBy(asc(financialDomain.sortOrder), asc(financialDomain.slug))
              .limit(51),
            db
              .select()
              .from(financialCategory)
              .where(eq(financialCategory.enabled, true))
              .orderBy(asc(financialCategory.sortOrder), asc(financialCategory.slug))
              .limit(5001),
          ]);
          const result = financeCatalogSchema.parse({
            domains: domains.map((domain) => ({
              ...domain,
              categories: categories.filter((category) => category.domainId === domain.id),
            })),
          });
          return success(result);
        }),
      ),
  });
}
