import {
  type QueryClient,
  type QueryKey,
  queryOptions,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import type { DisplayPreferences } from "@timestate/feature-intl";
import type { z } from "zod";
import { useMutationFeedback } from "./feedback.js";
import {
  type RpcProcedureInput,
  type TimestateClientConfig,
  timestateRpcCall,
} from "./transport.js";

export type QueryScope = {
  actorId: string | null;
  preferences: DisplayPreferences;
  config?: TimestateClientConfig;
};
export class ApiFailure extends Error {
  constructor(
    message: string,
    readonly status: "failed" | "error",
    readonly code: string,
  ) {
    super(message);
    this.name = "ApiFailure";
  }
}
type ProcedureShape<T extends z.ZodType<RpcProcedureInput>> = {
  clientSchema: T;
  schema: z.ZodType;
};
export function defineProcedure<T extends z.ZodType<RpcProcedureInput>, D extends z.ZodType>(
  domain: string,
  path: string,
  definition: ProcedureShape<T>,
  dataSchema: D,
) {
  async function call(
    scope: QueryScope,
    input: z.output<T>,
    signal?: AbortSignal,
  ): Promise<z.output<D>> {
    const parsed = definition.schema.safeParse(input);
    if (!parsed.success) throw new ApiFailure("Invalid request", "failed", "VALIDATION_FAILED");
    // Preserve original wire types. Server validates and normalizes using the same contract.
    const envelope = await timestateRpcCall(path, input, scope.preferences, {
      ...scope.config,
      ...(signal ? { signal } : {}),
    });
    if (envelope.status !== "success")
      throw new ApiFailure(envelope.message, envelope.status, envelope.error?.code ?? "UNEXPECTED");
    const result = dataSchema.safeParse(envelope.data);
    if (!result.success) throw new ApiFailure("Invalid API data", "error", "MALFORMED_RESPONSE");
    return result.data;
  }
  return {
    domain,
    path,
    call,
    key: (scope: QueryScope, input: z.output<T>) =>
      [...domainKey(scope, domain), path, input] as const,
    query: (
      scope: QueryScope,
      input: z.output<T>,
      options: { enabled?: boolean; staleTime?: number } = {},
    ) =>
      queryOptions({
        queryKey: [...domainKey(scope, domain), path, input] as const,
        queryFn: ({ signal }) => call(scope, input, signal),
        retry: false,
        ...options,
      }),
  };
}
export function domainKey(scope: QueryScope, domain: string) {
  return ["timestate", scope.actorId, scope.preferences.locale, domain] as const;
}
export async function invalidateDomains(
  client: QueryClient,
  scope: QueryScope,
  domains: readonly string[],
) {
  await Promise.all(
    domains.map((domain) => client.invalidateQueries({ queryKey: domainKey(scope, domain) })),
  );
}
export type OptimisticUpdate<I, D> = {
  key: (input: I) => QueryKey;
  update: (previous: D | undefined, input: I) => D | undefined;
};
export function useKitMutation<I, D, C = D>(
  scope: QueryScope,
  procedure: { call: (scope: QueryScope, input: I) => Promise<D>; path: string },
  domains: readonly string[],
  optimistic?: OptimisticUpdate<I, C>,
) {
  const client = useQueryClient();
  const feedback = useMutationFeedback();
  return useMutation({
    mutationFn: (input: I) => procedure.call(scope, input),
    retry: false,
    onMutate: async (input) => {
      const toastId = feedback.begin(procedure.path);
      if (!optimistic) return { toastId };
      const key = optimistic.key(input);
      await client.cancelQueries({ queryKey: key, exact: true });
      const previous = client.getQueryData<C>(key);
      const next = optimistic.update(previous, input);
      if (next !== undefined) client.setQueryData(key, next);
      return { toastId, key, previous, next };
    },
    onSuccess: (_data, _input, state) => {
      if (state) feedback.finish(state.toastId, "success", "Completed");
    },
    onError: (cause, _input, state) => {
      if (state?.key && client.getQueryData(state.key) === state.next) {
        if (state.previous === undefined)
          client.removeQueries({ queryKey: state.key, exact: true });
        else client.setQueryData(state.key, state.previous);
      }
      if (state)
        feedback.finish(
          state.toastId,
          cause instanceof ApiFailure ? cause.status : "error",
          cause.message,
        );
    },
    onSettled: () => invalidateDomains(client, scope, domains),
  });
}
