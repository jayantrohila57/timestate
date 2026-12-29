import { useQuery } from "@tanstack/react-query";

import {
  defineMutationProcedure,
  defineQueryProcedure,
  type QueryScope,
  useKitMutation,
} from "@timestate/feature-query-kit";

import {
  workflowBatchList,
  workflowBatchRecord,
  workflowInputs,
} from "./import-workflow.schema.js";

export const importCreate = defineMutationProcedure(
  "upload",
  "library/importCreate",
  workflowInputs.create,
  workflowBatchRecord,
);
export const importGet = defineQueryProcedure(
  "upload",
  "library/importGet",
  workflowInputs.get,
  workflowBatchRecord,
);
export const importList = defineQueryProcedure(
  "upload",
  "library/importList",
  workflowInputs.list,
  workflowBatchList,
);
export const importProcess = defineMutationProcedure(
  "upload",
  "library/importProcess",
  workflowInputs.process,
  workflowBatchRecord,
);
export const importRetryItem = defineMutationProcedure(
  "upload",
  "library/importRetryItem",
  workflowInputs.retryItem,
  workflowBatchRecord,
);
export const importCancelItem = defineMutationProcedure(
  "upload",
  "library/importCancelItem",
  workflowInputs.cancelItem,
  workflowBatchRecord,
);
export const importCancel = defineMutationProcedure(
  "upload",
  "library/importCancel",
  workflowInputs.cancelBatch,
  workflowBatchRecord,
);
export const importPassword = defineMutationProcedure(
  "upload",
  "library/importPassword",
  workflowInputs.password,
  workflowBatchRecord,
);
const invalidate = ["upload", "file", "folder", "metadata", "notifications", "activity", "stats"];
export const useImportCreate = (scope: QueryScope) =>
  useKitMutation(scope, importCreate, invalidate);
export const useImportGet = (...args: Parameters<typeof importGet.query>) =>
  useQuery(importGet.query(...args));
export const useImportList = (...args: Parameters<typeof importList.query>) =>
  useQuery(importList.query(...args));
export const useImportProcess = (scope: QueryScope) =>
  useKitMutation(scope, importProcess, invalidate);
export const useImportRetryItem = (scope: QueryScope) =>
  useKitMutation(scope, importRetryItem, invalidate);
export const useImportCancelItem = (scope: QueryScope) =>
  useKitMutation(scope, importCancelItem, invalidate);
export const useImportCancel = (scope: QueryScope) =>
  useKitMutation(scope, importCancel, invalidate);
// Password calls intentionally do not use React Query mutations; mutation variables would retain plaintext in cache.
export const callImportPassword = importPassword.callEnvelope;
export const callImportCreate = importCreate.callEnvelope;
export const callImportGet = importGet.callEnvelope;
export const callImportList = importList.callEnvelope;
export const callImportProcess = importProcess.callEnvelope;
export const callImportRetryItem = importRetryItem.callEnvelope;
export const callImportCancelItem = importCancelItem.callEnvelope;
export const callImportCancel = importCancel.callEnvelope;
export {
  workflowBatchList,
  workflowBatchRecord,
  workflowItemRecord,
  workflowItemStatus,
  workflowStage,
} from "./import-workflow.schema.js";
