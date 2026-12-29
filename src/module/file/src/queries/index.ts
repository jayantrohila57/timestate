import { useQuery } from "@tanstack/react-query";

import { fileDownload, fileGet, fileList, fileStorageQuota } from "./contracts.js";

export const fileListQueryOptions = fileList.query;

export const fileGetQueryOptions = fileGet.query;

export const fileDownloadQueryOptions = (...args: Parameters<typeof fileDownload.query>) =>
  fileDownload.query(args[0], args[1], { ...args[2], staleTime: 0, gcTime: 0 });

export * from "./contracts.js";

export const callFileList = fileList.callEnvelope;
export const useFileList = (...args: Parameters<typeof fileList.query>) =>
  useQuery(fileList.query(...args));

export const callFileGet = fileGet.callEnvelope;
export const useFileGet = (...args: Parameters<typeof fileGet.query>) =>
  useQuery(fileGet.query(...args));

export const callFileDownload = fileDownload.callEnvelope;
export const useFileDownload = (...args: Parameters<typeof fileDownloadQueryOptions>) =>
  useQuery(fileDownloadQueryOptions(...args));

export * from "./file.stats.query.js";

export const fileStorageQuotaQueryOptions = fileStorageQuota.query;
export const callFileStorageQuota = fileStorageQuota.callEnvelope;
export const useFileStorageQuota = (...args: Parameters<typeof fileStorageQuota.query>) =>
  useQuery(fileStorageQuota.query(...args));
