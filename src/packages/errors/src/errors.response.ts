import { z } from "zod";

/** UI + client contract: `success` (ok), `failed` (expected — toast), `error` (unexpected — log + toast). */
export const timestateStatusSchema = z.enum(["success", "failed", "error"]);
export type TimestateStatus = z.infer<typeof timestateStatusSchema>;

export const rpcErrorSchema = z.object({
  code: z.string(),
  details: z.unknown().optional(),
});
export type RpcError = z.infer<typeof rpcErrorSchema>;

const envelopeFields = {
  message: z.string(),
  data: z.unknown().nullable(),
  error: z.union([rpcErrorSchema, z.null()]),
};

export function timestateResponseSchema<T extends z.ZodType>(dataSchema: T) {
  return z.object({
    status: timestateStatusSchema,
    ...envelopeFields,
    data: z.union([dataSchema, z.null()]),
  });
}

/** Fixed RPC output — same keys on every response. */
export type TimestateResponse<T> = {
  status: TimestateStatus;
  message: string;
  data: T | null;
  error: RpcError | null;
};

export function success<T>(data: T, message = ""): TimestateResponse<T> {
  return { status: "success", message, data, error: null };
}

export function failed(
  message: string,
  options?: { code?: string; data?: unknown; details?: unknown },
): TimestateResponse<never> {
  const code = options?.code ?? "FAILED";
  const error: RpcError =
    options?.details !== undefined ? { code, details: options.details } : { code };
  return {
    status: "failed",
    message,
    data: options?.data !== undefined ? (options.data as null) : null,
    error,
  };
}

export function error(
  message: string,
  options?: { code?: string; details?: unknown },
): TimestateResponse<never> {
  const code = options?.code ?? "UNEXPECTED";
  const error: RpcError =
    options?.details !== undefined ? { code, details: options.details } : { code };
  return {
    status: "error",
    message,
    data: null,
    error,
  };
}

export function isTimestateResponse<T>(value: unknown): value is TimestateResponse<T> {
  if (!value || typeof value !== "object" || !("status" in value)) {
    return false;
  }
  const record = value as {
    status: unknown;
    message: unknown;
    data: unknown;
    error: unknown;
  };
  const { status, message, error } = record;
  if (status !== "success" && status !== "failed" && status !== "error") {
    return false;
  }
  return (
    typeof message === "string" &&
    "data" in record &&
    "error" in record &&
    (error === null || typeof error === "object")
  );
}
