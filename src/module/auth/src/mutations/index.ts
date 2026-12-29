import { type QueryScope, useKitMutation } from "@timestate/feature-query-kit";

import { requestMagicLink, signIn, signOut, signUp, startSocialSignIn } from "./contracts.js";

export const useSignUpMutation = (scope: QueryScope) =>
  useKitMutation(scope, signUp, ["auth", "activity", "stats"]);
export const useSignInMutation = (scope: QueryScope) =>
  useKitMutation(scope, signIn, ["auth", "activity", "stats"]);
export const useSignOutMutation = (scope: QueryScope) =>
  useKitMutation(scope, signOut, ["auth", "activity", "stats"]);

export * from "./contracts.js";

export const callAuthSignUp = signUp.callEnvelope;
export const useAuthSignUp = useSignUpMutation;

export const callAuthSignIn = signIn.callEnvelope;
export const useAuthSignIn = useSignInMutation;

export const callAuthSignOut = signOut.callEnvelope;
export const useAuthSignOut = useSignOutMutation;

export * from "./personal.contracts.js";

import {
  changePersonalPassword,
  revokeOtherPersonalSessions,
  revokePersonalSession,
  updateProfile,
} from "./personal.contracts.js";

export const useUpdatePersonalProfile = (scope: QueryScope) =>
  useKitMutation(scope, updateProfile, ["auth", "activity"]);
export const useRevokePersonalSession = (scope: QueryScope) =>
  useKitMutation(scope, revokePersonalSession, ["auth", "activity"]);

export const useChangePersonalPassword = (scope: QueryScope) =>
  useKitMutation(scope, changePersonalPassword, ["auth", "activity"]);
export const useRevokeOtherPersonalSessions = (scope: QueryScope) =>
  useKitMutation(scope, revokeOtherPersonalSessions, ["auth", "activity"]);

export * from "./ai.contracts.js";

import { updateAiPreference } from "./ai.contracts.js";

export const useUpdateAiPreference = (scope: QueryScope) =>
  useKitMutation(scope, updateAiPreference, ["auth"]);

export { updateAiCredential } from "./ai.contracts.js";

export const useRequestMagicLink = (scope: QueryScope) =>
  useKitMutation(scope, requestMagicLink, ["auth"]);
export const useStartSocialSignIn = (scope: QueryScope) =>
  useKitMutation(scope, startSocialSignIn, ["auth"]);

export * from "./connection.contracts.js";
export * from "./deletion.contracts.js";
export * from "./mcp.contracts.js";
