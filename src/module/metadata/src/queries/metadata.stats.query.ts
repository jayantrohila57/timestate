import { useQuery } from "@tanstack/react-query";

import { metadataStats } from "./metadata.stats.contract.js";

export { metadataStats };
export const metadataStatsQueryOptions = metadataStats.query;
export const callMetadataStats = metadataStats.callEnvelope;
export const useMetadataStats = (...args: Parameters<typeof metadataStats.query>) =>
  useQuery(metadataStats.query(...args));

export {
  callMetadataStats as callStatsMetadata,
  metadataStatsQueryOptions as metadataQueryOptions,
  useMetadataStats as useStatsMetadata,
};
