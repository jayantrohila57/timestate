import { buildTimestateRequestHeaders, type DisplayPreferences } from "@timestate/feature-intl";
import {
  ERROR_CODES,
  isTimestateResponse,
  type TimestateResponse,
  timestateStatusSchema,
} from "@timestate/packages-errors";

export type RpcProcedureInput = {
  readonly query?: Record<string, unknown>;
  readonly params?: Record<string, unknown>;
  readonly body?: unknown;
};

export type TimestateClientConfig = {
  readonly apiOrigin?: string;
  readonly credentials?: RequestCredentials;
  readonly signal?: AbortSignal;
  /** Client presentation minimum, measured from the real request start. */
  readonly minimumDurationMs?: number;
};

export const DEFAULT_RPC_MINIMUM_DURATION_MS = 500;

const RPC_PREFIX = "/api/rpc" as const;

const defaultConfig: Required<Pick<TimestateClientConfig, "apiOrigin" | "credentials">> = {
  apiOrigin: "",
  credentials: "include",
};

function joinProcedureUrl(apiOrigin: string, procedure: string): string {
  const base = apiOrigin.replace(/\/$/, "");
  const path = procedure.replace(/^\//, "");
  return `${base}${RPC_PREFIX}/${path}`;
}

type OrpcWireBody<T> = {
  readonly json?: T;
};

/** Parse oRPC JSON responses into the Timestate envelope. */
export function parseTimestateEnvelope<T>(payload: unknown): TimestateResponse<T> {
  const record = payload as OrpcWireBody<TimestateResponse<T>>;
  const envelope = record.json ?? payload;
  if (!isTimestateResponse<T>(envelope)) {
    return {
      status: "error",
      message: "Unexpected API response",
      data: null,
      error: { code: ERROR_CODES.MALFORMED_RESPONSE },
    };
  }
  return envelope;
}

/** Wait only for the presentation remainder; abort cancels the wait immediately. */
function waitForMinimumDuration(duration: number, signal?: AbortSignal): Promise<void> {
  signal?.throwIfAborted();
  if (duration <= 0) return Promise.resolve();
  return new Promise((resolve, reject) => {
    function onAbort() {
      clearTimeout(timer);
      reject(signal?.reason);
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, duration);
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

/** Shared browser oRPC envelope transport. Network starts now; fast results stay pending at least the configured minimum. */
export async function timestateRpcCall<TData>(
  procedure: string,
  input: RpcProcedureInput,
  preferences: DisplayPreferences,
  config: TimestateClientConfig = {},
): Promise<TimestateResponse<TData>> {
  const started = performance.now();
  const minimum = config.minimumDurationMs ?? DEFAULT_RPC_MINIMUM_DURATION_MS;
  try {
    return await callRpcEnvelope<TData>(procedure, input, preferences, config);
  } finally {
    await waitForMinimumDuration(minimum - (performance.now() - started), config.signal);
  }
}

/** Real JSON request; direct REST, MCP, SSE and uploads do not pass through this wrapper. */
async function callRpcEnvelope<TData>(
  procedure: string,
  input: RpcProcedureInput,
  preferences: DisplayPreferences,
  config: TimestateClientConfig = {},
): Promise<TimestateResponse<TData>> {
  const { apiOrigin, credentials, signal } = { ...defaultConfig, ...config };
  const intlHeaders = buildTimestateRequestHeaders(preferences);

  let response: Response;
  try {
    response = await fetch(joinProcedureUrl(apiOrigin, procedure), {
      method: "POST",
      credentials,
      ...(signal ? { signal } : {}),
      headers: {
        "content-type": "application/json",
        ...intlHeaders,
      },
      body: JSON.stringify({
        json: {
          query: input.query ?? {},
          params: input.params ?? {},
          body: input.body,
        },
      }),
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    return {
      status: "error",
      message: "Network error",
      data: null,
      error: { code: ERROR_CODES.NETWORK_ERROR },
    };
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    return {
      status: "error",
      message: "Invalid API response",
      data: null,
      error: { code: ERROR_CODES.MALFORMED_RESPONSE },
    };
  }

  const envelope = parseTimestateEnvelope<TData>(payload);
  if (timestateStatusSchema.safeParse(envelope.status).success) {
    return envelope;
  }

  return {
    status: "error",
    message: "Unexpected API response",
    data: null,
    error: { code: ERROR_CODES.MALFORMED_RESPONSE },
  };
}
