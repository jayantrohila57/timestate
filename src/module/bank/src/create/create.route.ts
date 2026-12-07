import type { PermissionPolicy } from "@timestate/feature-permissions";
import { failed, success, timestateResponseSchema } from "@timestate/packages-errors";
import { authenticatedProcedure, restRoute, runEnvelope } from "@timestate/packages-rpc";
import { BANK_PROCEDURES } from "../bank.constants.js";
import { createBankController } from "./create.controller.js";
import { createBankDataSchema, createBankInput } from "./create.schema.js";

export function createBankRoute(policy: PermissionPolicy) {
  const controller = createBankController(policy);

  return authenticatedProcedure
    .meta(
      restRoute("POST", "/banks", "Bank", {
        summary: "Create a bank record",
        description:
          "Requires the `admin` role and an authenticated session. Returns the persisted record. Validation failures use envelope `failed` with `VALIDATION_FAILED`. Permission denials use `FORBIDDEN`.",
        successStatus: 201,
        responseExamples: {
          created: {
            summary: "Record created",
            value: success({
              id: "00000000-0000-4000-8000-000000000001",
              name: "Example Bank",
              ownerId: "user-admin",
              createdAt: "2026-01-01T00:00:00.000Z",
            }),
          },
          forbidden: {
            summary: "Caller lacks create.bank",
            value: failed("Forbidden", { code: "FORBIDDEN" }),
          },
        },
      }),
    )
    .input(createBankInput.clientSchema)
    .output(timestateResponseSchema(createBankDataSchema))
    .handler(({ context, input }) =>
      runEnvelope(context, { procedure: BANK_PROCEDURES.create }, createBankInput, input, (req) =>
        controller.create(context, req.body),
      ),
    );
}
