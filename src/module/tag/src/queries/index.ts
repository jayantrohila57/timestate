import { useQuery } from "@tanstack/react-query";

import { fileTagsGet, tagsList } from "./contracts.js";

export const tagsListQueryOptions = tagsList.query;

export const fileTagsGetQueryOptions = fileTagsGet.query;

export * from "./contracts.js";

export const callTagList = tagsList.callEnvelope;
export const useTagList = (...args: Parameters<typeof tagsList.query>) =>
  useQuery(tagsList.query(...args));

export const callFileTagsGet = fileTagsGet.callEnvelope;
export const useFileTagsGet = (...args: Parameters<typeof fileTagsGet.query>) =>
  useQuery(fileTagsGet.query(...args));

export * from "./tag.stats.query.js";
