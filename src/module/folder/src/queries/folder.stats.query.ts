import { useQuery } from "@tanstack/react-query";

import { folderStats } from "./folder.stats.contract.js";

export { folderStats };
export const folderStatsQueryOptions = folderStats.query;
export const callFolderStats = folderStats.callEnvelope;
export const useFolderStats = (...args: Parameters<typeof folderStats.query>) =>
  useQuery(folderStats.query(...args));

export {
  callFolderStats as callStatsFolders,
  folderStatsQueryOptions as foldersQueryOptions,
  useFolderStats as useStatsFolders,
};
