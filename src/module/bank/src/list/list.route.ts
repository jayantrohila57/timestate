import type { PermissionPolicy } from "@timestate/feature-permissions";
import { failed, success, timestateResponseSchema } from "@timestate/packages-errors";
import { authenticatedProcedure, restRoute, runEnvelope } from "@timestate/packages-rpc";
import { BANK_PROCEDURES } from "../bank.constants.js";
import { listBanksController } from "./list.controller.js";
import { listBanksDataSchema, listBanksInput } from "./list.schema.js";

export function listBanksRoute(policy: PermissionPolicy) {
  const controller = listBanksController(policy);

  return authenticatedProcedure
    .meta(
      restRoute("GET", "/banks", "Bank", {
        summary: "List bank records",
        description:
          "Requires `list.bank`. Admins receive every record; viewers receive only records they own. Anonymous callers receive `UNAUTHORIZED`.",
        responseExamples: {
          scoped: {
            summary: "Visible records for the caller",
            value: success({
              items: [
                {
                  id: "00000000-0000-4000-8000-000000000001",
                  name: "Example Bank",
                  ownerId: "user-viewer",
                  createdAt: "2026-01-01T00:00:00.000Z",
                },
              ],
            }),
          },
          forbidden: {
            summary: "Caller lacks list.bank",
            value: failed("Forbidden", { code: "FORBIDDEN" }),
          },
        },
      }),
    )
    .input(listBanksInput.clientSchema)
    .output(timestateResponseSchema(listBanksDataSchema))
    .handler(({ context, input }) =>
      runEnvelope(context, { procedure: BANK_PROCEDURES.list }, listBanksInput, input, (req) =>
        controller.list(context, req.body),
      ),
    );
}
