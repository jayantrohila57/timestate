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
} from "../client-contracts.js";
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
