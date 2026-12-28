import { defineProcedure } from "@timestate/feature-query-kit";
import {
  emptyInput,
  mutationOutput,
  sessionOutput,
  signInInput,
  signUpInput,
} from "./schema/auth.schema.js";
export const signUp = defineProcedure(
  "auth",
  "auth/signUp",
  signUpInput,
  mutationOutput.shape.data,
);
export const signIn = defineProcedure(
  "auth",
  "auth/signIn",
  signInInput,
  mutationOutput.shape.data,
);
export const session = defineProcedure(
  "auth",
  "auth/session",
  emptyInput,
  sessionOutput.shape.data,
);
export const signOut = defineProcedure(
  "auth",
  "auth/signOut",
  emptyInput,
  mutationOutput.shape.data,
);
