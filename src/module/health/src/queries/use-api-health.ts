import { useQuery } from "@tanstack/react-query";

import {
  apiRequestStatus,
  type QueryScope,
  useMutationFeedback,
  useOnlineStatus,
} from "@timestate/feature-query-kit";

import {
  aiSummaryQueryOptions,
  dbSummaryQueryOptions,
  storageSummaryQueryOptions,
} from "./index.js";

export function useApiHealth(scope: QueryScope) {
  const empty = { query: {}, params: {}, body: {} };
  const database = useQuery(dbSummaryQueryOptions(scope, empty));
  const storage = useQuery(storageSummaryQueryOptions(scope, empty));
  const ai = useQuery(aiSummaryQueryOptions(scope, empty));
  const online = useOnlineStatus(),
    feedback = useMutationFeedback();
  async function refresh() {
    const id = feedback.begin("Refresh API health");
    try {
      const results = await Promise.all([database.refetch(), storage.refetch(), ai.refetch()]);
      if (results.some((r) => r.isError)) {
        feedback.finish(id, "error", "Health refresh failed.");
        return false;
      }
      if (results.some((r) => !r.data?.ok)) {
        feedback.finish(id, "failed", "One or more dependencies are unavailable.");
        return false;
      }
      feedback.finish(id, "success", "API dependencies are reachable.");
      return true;
    } catch {
      feedback.finish(id, "error", "Health refresh failed.");
      return false;
    }
  }
  return {
    online,
    database,
    storage,
    ai,
    pending: database.isPending || storage.isPending || ai.isPending,
    status: {
      database: apiRequestStatus(database),
      storage: apiRequestStatus(storage),
      ai: apiRequestStatus(ai),
    },
    refresh,
  };
}
