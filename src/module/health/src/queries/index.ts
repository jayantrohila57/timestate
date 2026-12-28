import { useQuery } from "@tanstack/react-query";

import { defineQueryProcedure } from "@timestate/feature-query-kit";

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

export const dbOk = defineQueryProcedure("health", "health/db/ok", dbOkInput, dbOkData);

export const dbOkQueryOptions = dbOk.query;

export const dbSummary = defineQueryProcedure(
  "health",
  "health/db/summary",
  dbSummaryInput,
  dbSummaryData,
);

export const dbSummaryQueryOptions = dbSummary.query;

export const storageOk = defineQueryProcedure(
  "health",
  "health/storage/ok",
  storageOkInput,
  storageOkData,
);

export const storageOkQueryOptions = storageOk.query;

export const storageSummary = defineQueryProcedure(
  "health",
  "health/storage/summary",
  storageSummaryInput,
  storageSummaryData,
);

export const storageSummaryQueryOptions = storageSummary.query;

export const aiOk = defineQueryProcedure("health", "health/ai/ok", aiOkInput, aiOkData);

export const aiOkQueryOptions = aiOk.query;

export const aiSummary = defineQueryProcedure(
  "health",
  "health/ai/summary",
  aiSummaryInput,
  aiSummaryData,
);

export const aiSummaryQueryOptions = aiSummary.query;

export const sessionWhoami = defineQueryProcedure(
  "health",
  "health/session/whoami",
  sessionWhoamiInput,
  sessionWhoamiData,
);

export const sessionWhoamiQueryOptions = sessionWhoami.query;

export const callHealthDbOk = dbOk.callEnvelope;
export const useHealthDbOk = (...args: Parameters<typeof dbOk.query>) =>
  useQuery(dbOk.query(...args));

export const callHealthDbSummary = dbSummary.callEnvelope;
export const useHealthDbSummary = (...args: Parameters<typeof dbSummary.query>) =>
  useQuery(dbSummary.query(...args));

export const callHealthStorageOk = storageOk.callEnvelope;
export const useHealthStorageOk = (...args: Parameters<typeof storageOk.query>) =>
  useQuery(storageOk.query(...args));

export const callHealthStorageSummary = storageSummary.callEnvelope;
export const useHealthStorageSummary = (...args: Parameters<typeof storageSummary.query>) =>
  useQuery(storageSummary.query(...args));

export const callHealthAiOk = aiOk.callEnvelope;
export const useHealthAiOk = (...args: Parameters<typeof aiOk.query>) =>
  useQuery(aiOk.query(...args));

export const callHealthAiSummary = aiSummary.callEnvelope;
export const useHealthAiSummary = (...args: Parameters<typeof aiSummary.query>) =>
  useQuery(aiSummary.query(...args));

export const callHealthSessionWhoami = sessionWhoami.callEnvelope;
export const useHealthSessionWhoami = (...args: Parameters<typeof sessionWhoami.query>) =>
  useQuery(sessionWhoami.query(...args));
