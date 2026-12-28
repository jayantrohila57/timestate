import { useQuery } from "@tanstack/react-query";

import { uploadGet, uploadList } from "./contracts.js";

export const uploadGetQueryOptions = uploadGet.query;

export const uploadListQueryOptions = uploadList.query;

export * from "./contracts.js";

export const callUploadGet = uploadGet.callEnvelope;
export const useUploadGet = (...args: Parameters<typeof uploadGet.query>) =>
  useQuery(uploadGet.query(...args));

export const callUploadList = uploadList.callEnvelope;
export const useUploadList = (...args: Parameters<typeof uploadList.query>) =>
  useQuery(uploadList.query(...args));

export * from "./upload.stats.query.js";
