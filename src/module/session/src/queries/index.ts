import { useQuery } from "@tanstack/react-query";

import { sessionsList } from "./contracts.js";

export const sessionsListQueryOptions = sessionsList.query;

export * from "./contracts.js";

export const callSessionList = sessionsList.callEnvelope;
export const useSessionList = (...args: Parameters<typeof sessionsList.query>) =>
  useQuery(sessionsList.query(...args));
