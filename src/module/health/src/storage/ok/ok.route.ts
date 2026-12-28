import { failed, success, timestateResponseSchema } from "@timestate/packages-errors";
import { publicProcedure, restRoute, runEnvelope } from "@timestate/packages-rpc";

import { HEALTH_PROCEDURES } from "../../health.constants.js";
import { okController } from "./ok.controller.js";
import { okDataSchema, okProcedureInput } from "./ok.schema.js";

export const okRoute = publicProcedure
  .meta(
    restRoute("GET", "/health/storage/ok", "Health", {
      summary: "Check object storage connectivity",
      description:
        "Lists buckets with the configured S3-compatible client. Returns `data.ok: true` when reachable. A failed check returns `status: failed` and `STORAGE_PING_FAILED`.",
      responseExamples: {
        reachable: { summary: "Dependency reachable", value: success({ ok: true }) },
        unreachable: {
          summary: "Dependency unreachable",
          value: failed("object storage ping failed", { code: "STORAGE_PING_FAILED" }),
        },
      },
    }),
  )
  .input(okProcedureInput.clientSchema)
  .output(timestateResponseSchema(okDataSchema))
  .handler(({ context, input }) =>
    runEnvelope(
      context,
      { procedure: HEALTH_PROCEDURES.storage.ok },
      okProcedureInput,
      input,
      (req) => okController.check(context, req.body),
    ),
  );
