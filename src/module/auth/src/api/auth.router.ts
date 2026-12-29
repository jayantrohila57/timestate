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
  const service = createAuthService(auth, baseUrl, options);
  return rpcBase.router({
    ...authQueryProcedures(options.providers),
    ...authMutationProcedures(service, options.providers),
    ...personalProcedures(auth, service.mutate),
    ...aiProcedures(),
  });
}
