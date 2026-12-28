import { defineProcedure } from "@timestate/feature-query-kit";
import { okDataSchema as aiOkData, okProcedureInput as aiOkInput } from "../ai/ok/ok.schema.js";
import {
  summaryOutputSchema as aiSummaryData,
  summaryProcedureInput as aiSummaryInput,
} from "../ai/summary/summary.schema.js";
import { okDataSchema as dbOkData, okProcedureInput as dbOkInput } from "../db/ok/ok.schema.js";
import {
  summaryOutputSchema as dbSummaryData,
  summaryProcedureInput as dbSummaryInput,
} from "../db/summary/summary.schema.js";
import {
  whoamiDataSchema as sessionWhoamiData,
  whoamiProcedureInput as sessionWhoamiInput,
} from "../session/whoami/whoami.schema.js";
import {
  okDataSchema as storageOkData,
  okProcedureInput as storageOkInput,
} from "../storage/ok/ok.schema.js";
import {
  summaryOutputSchema as storageSummaryData,
  summaryProcedureInput as storageSummaryInput,
} from "../storage/summary/summary.schema.js";
export const dbOk = defineProcedure("health", "health/db/ok", dbOkInput, dbOkData);
export const dbOkQueryOptions = dbOk.query;
export const dbSummary = defineProcedure(
  "health",
  "health/db/summary",
  dbSummaryInput,
  dbSummaryData,
);
export const dbSummaryQueryOptions = dbSummary.query;
export const storageOk = defineProcedure(
  "health",
  "health/storage/ok",
  storageOkInput,
  storageOkData,
);
export const storageOkQueryOptions = storageOk.query;
export const storageSummary = defineProcedure(
  "health",
  "health/storage/summary",
  storageSummaryInput,
  storageSummaryData,
);
export const storageSummaryQueryOptions = storageSummary.query;
export const aiOk = defineProcedure("health", "health/ai/ok", aiOkInput, aiOkData);
export const aiOkQueryOptions = aiOk.query;
export const aiSummary = defineProcedure(
  "health",
  "health/ai/summary",
  aiSummaryInput,
  aiSummaryData,
);
export const aiSummaryQueryOptions = aiSummary.query;
export const sessionWhoami = defineProcedure(
  "health",
  "health/session/whoami",
  sessionWhoamiInput,
  sessionWhoamiData,
);
export const sessionWhoamiQueryOptions = sessionWhoami.query;
