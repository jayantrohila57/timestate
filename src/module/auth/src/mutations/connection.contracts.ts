import {
  defineMutationProcedure,
  type QueryScope,
  useKitMutation,
} from "@timestate/feature-query-kit";

import {
  socialLinkOutput,
  startSocialLinkInput,
  unlinkSocialAccountInput,
} from "../schema/auth.connection.schema.js";
import { mutationOutput } from "../schema/auth.schema.js";

export const startSocialLink = defineMutationProcedure(
  "auth",
  "auth/startSocialLink",
  startSocialLinkInput,
  socialLinkOutput.shape.data,
);
export const unlinkSocialAccount = defineMutationProcedure(
  "auth",
  "auth/unlinkSocialAccount",
  unlinkSocialAccountInput,
  mutationOutput.shape.data,
);
export const useStartSocialLink = (scope: QueryScope) =>
  useKitMutation(scope, startSocialLink, ["auth", "activity"]);
export const useUnlinkSocialAccount = (scope: QueryScope) =>
  useKitMutation(scope, unlinkSocialAccount, ["auth", "activity"]);
