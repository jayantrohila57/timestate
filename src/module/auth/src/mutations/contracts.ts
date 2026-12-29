import { defineMutationProcedure } from "@timestate/feature-query-kit";

import {
  emptyInput,
  magicLinkInput,
  mutationOutput,
  signInInput,
  signUpInput,
  socialSignInInput,
  socialSignInOutput,
} from "../schema/auth.schema.js";

export const signUp = defineMutationProcedure(
  "auth",
  "auth/signUp",
  signUpInput,
  mutationOutput.shape.data,
);

export const signIn = defineMutationProcedure(
  "auth",
  "auth/signIn",
  signInInput,
  mutationOutput.shape.data,
);

export const signOut = defineMutationProcedure(
  "auth",
  "auth/signOut",
  emptyInput,
  mutationOutput.shape.data,
);

export const requestMagicLink = defineMutationProcedure(
  "auth",
  "auth/requestMagicLink",
  magicLinkInput,
  mutationOutput.shape.data,
);
export const startSocialSignIn = defineMutationProcedure(
  "auth",
  "auth/startSocialSignIn",
  socialSignInInput,
  socialSignInOutput.shape.data,
);
