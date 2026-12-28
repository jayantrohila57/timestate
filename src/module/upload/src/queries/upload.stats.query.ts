import { useQuery } from "@tanstack/react-query";

import { uploadStats } from "./upload.stats.contract.js";

export { uploadStats };
export const uploadStatsQueryOptions = uploadStats.query;
export const callUploadStats = uploadStats.callEnvelope;
export const useUploadStats = (...args: Parameters<typeof uploadStats.query>) =>
  useQuery(uploadStats.query(...args));

export {
  callUploadStats as callStatsUploads,
  uploadStatsQueryOptions as uploadsQueryOptions,
  useUploadStats as useStatsUploads,
};
