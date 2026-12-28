import { useQuery } from "@tanstack/react-query";

import { userGet, usersList } from "./contracts.js";

export const usersListQueryOptions = usersList.query;

export const userGetQueryOptions = userGet.query;

export * from "./contracts.js";

export const callUserList = usersList.callEnvelope;
export const useUserList = (...args: Parameters<typeof usersList.query>) =>
  useQuery(usersList.query(...args));

export const callUserGet = userGet.callEnvelope;
export const useUserGet = (...args: Parameters<typeof userGet.query>) =>
  useQuery(userGet.query(...args));
