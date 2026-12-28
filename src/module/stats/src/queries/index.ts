import { useQuery } from "@tanstack/react-query";

import {
  activities,
  audits,
  auth,
  categories,
  files,
  folders,
  metadata,
  notifications,
  tags,
  uploads,
} from "./contracts.js";

export const filesQueryOptions = files.query;

export const foldersQueryOptions = folders.query;

export const uploadsQueryOptions = uploads.query;

export const activitiesQueryOptions = activities.query;

export const notificationsQueryOptions = notifications.query;

export const authQueryOptions = auth.query;

export const categoriesQueryOptions = categories.query;

export const tagsQueryOptions = tags.query;

export const metadataQueryOptions = metadata.query;

export const auditsQueryOptions = audits.query;

export * from "./contracts.js";

export const callStatsFiles = files.callEnvelope;
export const useStatsFiles = (...args: Parameters<typeof files.query>) =>
  useQuery(files.query(...args));

export const callStatsFolders = folders.callEnvelope;
export const useStatsFolders = (...args: Parameters<typeof folders.query>) =>
  useQuery(folders.query(...args));

export const callStatsUploads = uploads.callEnvelope;
export const useStatsUploads = (...args: Parameters<typeof uploads.query>) =>
  useQuery(uploads.query(...args));

export const callStatsActivities = activities.callEnvelope;
export const useStatsActivities = (...args: Parameters<typeof activities.query>) =>
  useQuery(activities.query(...args));

export const callStatsNotifications = notifications.callEnvelope;
export const useStatsNotifications = (...args: Parameters<typeof notifications.query>) =>
  useQuery(notifications.query(...args));

export const callStatsAuth = auth.callEnvelope;
export const useStatsAuth = (...args: Parameters<typeof auth.query>) =>
  useQuery(auth.query(...args));

export const callStatsCategories = categories.callEnvelope;
export const useStatsCategories = (...args: Parameters<typeof categories.query>) =>
  useQuery(categories.query(...args));

export const callStatsTags = tags.callEnvelope;
export const useStatsTags = (...args: Parameters<typeof tags.query>) =>
  useQuery(tags.query(...args));

export const callStatsMetadata = metadata.callEnvelope;
export const useStatsMetadata = (...args: Parameters<typeof metadata.query>) =>
  useQuery(metadata.query(...args));

export const callStatsAudits = audits.callEnvelope;
export const useStatsAudits = (...args: Parameters<typeof audits.query>) =>
  useQuery(audits.query(...args));
