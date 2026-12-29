import type { TimestateAuth } from "@timestate/feature-auth";

import { rpcBase } from "@timestate/packages-rpc";

import { type CreateAuthRpcRouterOptions, createAuthService } from "../services/auth.service.js";
import { aiProcedures } from "./auth.ai-procedures.js";
import { authMutationProcedures } from "./auth.mutation-procedures.js";
import { personalProcedures } from "./auth.personal-procedures.js";
import { authQueryProcedures } from "./auth.query-procedures.js";

export function createAuthRpcRouter(
  auth: TimestateAuth,
  baseUrl: string,
  options: CreateAuthRpcRouterOptions = {},
) {
  const { mutate } = createAuthService(auth, baseUrl, options);
  return rpcBase.router({
    ...authQueryProcedures(),
    ...authMutationProcedures(mutate),
    ...personalProcedures(auth, mutate),
    ...aiProcedures(),
  });
}
