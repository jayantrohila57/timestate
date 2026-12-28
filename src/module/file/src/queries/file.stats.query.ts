import { useQuery } from "@tanstack/react-query";

import { fileStats } from "./file.stats.contract.js";

export { fileStats };
export const fileStatsQueryOptions = fileStats.query;
export const callFileStats = fileStats.callEnvelope;
export const useFileStats = (...args: Parameters<typeof fileStats.query>) =>
  useQuery(fileStats.query(...args));

export {
  callFileStats as callStatsFiles,
  fileStatsQueryOptions as filesQueryOptions,
  useFileStats as useStatsFiles,
};
