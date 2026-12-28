import type { DisplayPreferences } from "@timestate/feature-intl";
import type { z } from "zod";

import {
  type QueryClient,
  type QueryKey,
  queryOptions,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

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
  mutationFeedback?: {
    pending: string;
    success: string;
    failure: (error: unknown) => string;
  };
};
export class ApiFailure extends Error {
  constructor(
    message: string,
    readonly status: "failed" | "error",
    readonly code: string,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = "ApiFailure";
  }
}
type ProcedureShape<T extends z.ZodType<RpcProcedureInput>> = {
  clientSchema: T;
  schema: z.ZodType;
};
export function defineQueryProcedure<T extends z.ZodType<RpcProcedureInput>, D extends z.ZodType>(
  domain: string,
  path: string,
  definition: ProcedureShape<T>,
  dataSchema: D,
) {
  async function callEnvelope(
    scope: QueryScope,
    input: z.output<T>,
    signal?: AbortSignal,
  ): Promise<{ status: "success"; data: z.output<D>; message: string; error: null }> {
    const parsed = definition.schema.safeParse(input);
    if (!parsed.success)
      throw new ApiFailure(
        "Invalid request",
        "failed",
        "VALIDATION_FAILED",
        parsed.error.issues.map((issue) => ({
          path: issue.path.map(String).join("."),
          message: issue.message,
          code: issue.code,
        })),
      );
    // Preserve original wire types. Server validates and normalizes using the same contract.
    const envelope = await timestateRpcCall(path, input, scope.preferences, {
      ...scope.config,
      ...(signal ? { signal } : {}),
    });
    if (envelope.status !== "success")
      throw new ApiFailure(
        envelope.message,
        envelope.status,
        envelope.error?.code ?? "UNEXPECTED",
        envelope.error?.details,
      );
    const result = dataSchema.safeParse(envelope.data);
    if (!result.success) throw new ApiFailure("Invalid API data", "error", "MALFORMED_RESPONSE");
    return { status: "success", data: result.data, message: envelope.message, error: null };
  }
  const call = async (scope: QueryScope, input: z.output<T>, signal?: AbortSignal) =>
    (await callEnvelope(scope, input, signal)).data;
  return {
    domain,
    path,
    call,
    callEnvelope,
    key: (scope: QueryScope, input: z.output<T>) =>
      [...domainKey(scope, domain), scope.preferences, path, input] as const,
    query: (
      scope: QueryScope,
      input: z.output<T>,
      options: { enabled?: boolean; staleTime?: number; gcTime?: number } = {},
    ) =>
      queryOptions({
        queryKey: [...domainKey(scope, domain), scope.preferences, path, input] as const,
        queryFn: ({ signal }) => call(scope, input, signal),
        retry: false,
        ...options,
      }),
  };
}
export function domainKey(scope: QueryScope, domain: string) {
  return ["timestate", scope.config?.apiOrigin ?? "", scope.actorId, domain] as const;
}
export function defineMutationProcedure<
  T extends z.ZodType<RpcProcedureInput>,
  D extends z.ZodType,
>(domain: string, path: string, definition: ProcedureShape<T>, dataSchema: D) {
  const { call, callEnvelope } = defineQueryProcedure(domain, path, definition, dataSchema);
  return { domain, path, call, callEnvelope };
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
  procedure: {
    callEnvelope: (
      scope: QueryScope,
      input: I,
    ) => Promise<{ status: "success"; data: D; message: string; error: null }>;
    path: string;
  },
  domains: readonly string[],
  optimistic?: OptimisticUpdate<I, C>,
) {
  const client = useQueryClient();
  const feedback = useMutationFeedback();
  return useMutation({
    mutationFn: (input: I) => procedure.callEnvelope(scope, input),
    gcTime: 0,
    retry: false,
    onMutate: async (input) => {
      const toastId = feedback.begin(
        procedure.path
          .split("/")
          .at(-1)
          ?.replace(/([a-z])([A-Z])/g, "$1 $2") ?? "Request",
        scope.mutationFeedback?.pending,
      );
      if (!optimistic) return { toastId };
      const key = optimistic.key(input);
      await client.cancelQueries({ queryKey: key, exact: true });
      const previous = client.getQueryData<C>(key);
      const next = optimistic.update(previous, input);
      if (next === undefined) return { toastId };
      client.setQueryData(key, next);
      return { toastId, key, previous, next: client.getQueryData<C>(key) };
    },
    onSuccess: (response, _input, state) => {
      if (state)
        feedback.finish(
          state.toastId,
          "success",
          scope.mutationFeedback?.success ?? response.message,
        );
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
          scope.mutationFeedback?.failure(cause) ?? cause.message,
        );
    },
    onSettled: () => invalidateDomains(client, scope, domains),
  });
}

export function apiRequestStatus(result: {
  isPending: boolean;
  isSuccess: boolean;
  isError: boolean;
  error: unknown;
}): "pending" | "success" | "failed" | "error" | "idle" {
  if (result.isPending) return "pending";
  if (result.isSuccess) return "success";
  if (result.isError) return result.error instanceof ApiFailure ? result.error.status : "error";
  return "idle";
}
