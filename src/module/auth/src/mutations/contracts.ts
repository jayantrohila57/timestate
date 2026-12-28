import { defineMutationProcedure } from "@timestate/feature-query-kit";

import { emptyInput, mutationOutput, signInInput, signUpInput } from "../schema/auth.schema.js";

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
