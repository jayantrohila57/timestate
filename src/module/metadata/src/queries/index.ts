import { useQuery } from "@tanstack/react-query";

import { metadataGet } from "./contracts.js";

export const metadataGetQueryOptions = metadataGet.query;

export * from "./contracts.js";

export const callMetadataGet = metadataGet.callEnvelope;
export const useMetadataGet = (...args: Parameters<typeof metadataGet.query>) =>
  useQuery(metadataGet.query(...args));

export * from "./metadata.stats.query.js";
