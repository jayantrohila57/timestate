import { type QueryScope, useKitMutation } from "@timestate/feature-query-kit";
import { signIn, signOut, signUp } from "../client-contracts.js";
export const useSignUpMutation = (scope: QueryScope) =>
  useKitMutation(scope, signUp, ["auth", "activity", "stats"]);
export const useSignInMutation = (scope: QueryScope) =>
  useKitMutation(scope, signIn, ["auth", "activity", "stats"]);
export const useSignOutMutation = (scope: QueryScope) =>
  useKitMutation(scope, signOut, ["auth", "activity", "stats"]);
