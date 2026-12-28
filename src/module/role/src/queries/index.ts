import { useQuery } from "@tanstack/react-query";

import { roleGet, rolesList } from "./contracts.js";

export const rolesListQueryOptions = rolesList.query;

export const roleGetQueryOptions = roleGet.query;

export * from "./contracts.js";

export const callRoleList = rolesList.callEnvelope;
export const useRoleList = (...args: Parameters<typeof rolesList.query>) =>
  useQuery(rolesList.query(...args));

export const callRoleGet = roleGet.callEnvelope;
export const useRoleGet = (...args: Parameters<typeof roleGet.query>) =>
  useQuery(roleGet.query(...args));
