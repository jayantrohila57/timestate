import type { DisplayPreferences } from "@timestate/feature-intl";

import {
  timestateRpcCall as call,
  type RpcProcedureInput,
  type TimestateClientConfig,
} from "@timestate/feature-query-kit";

import { env } from "@/env";

export {
  parseTimestateEnvelope,
  type RpcProcedureInput,
  type TimestateClientConfig,
} from "@timestate/feature-query-kit";
export function timestateRpcCall<T>(
  procedure: string,
  input: RpcProcedureInput,
  preferences: DisplayPreferences,
  config: TimestateClientConfig = {},
) {
  return call<T>(procedure, input, preferences, { apiOrigin: env.VITE_API_ORIGIN, ...config });
}
