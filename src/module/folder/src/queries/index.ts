import { useQuery } from "@tanstack/react-query";

import { folderGet, folderList } from "./contracts.js";

export const folderListQueryOptions = folderList.query;

export const folderGetQueryOptions = folderGet.query;

export * from "./contracts.js";

export const callFolderList = folderList.callEnvelope;
export const useFolderList = (...args: Parameters<typeof folderList.query>) =>
  useQuery(folderList.query(...args));

export const callFolderGet = folderGet.callEnvelope;
export const useFolderGet = (...args: Parameters<typeof folderGet.query>) =>
  useQuery(folderGet.query(...args));

export * from "./folder.stats.query.js";
