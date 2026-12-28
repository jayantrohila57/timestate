import type { Logger } from "@timestate/packages-logger";
import type { z } from "zod";
import type { TimestateRpcContext } from "./rpc.types.js";

import {
  ERROR_CODES,
  error,
  failed,
  fromUnknown,
  isFail,
  isOk,
  isTimestateResponse,
  problemToFailed,
  type Result,
  type RpcClientInput,
  type RpcProcedureInputDef,
  type RpcProcedureRequest,
  success,
  type TimestateResponse,
  validationFailedFromZod,
} from "@timestate/packages-errors";

import { withResponseMessage } from "./rpc.response-messages.js";

export type EnvelopeMeta = {
  procedure: string;
};

export function logTimestateResponse(
  logger: Logger,
  response: TimestateResponse<unknown>,
  meta: EnvelopeMeta & { requestId: string },
): void {
  const fields = {
    procedure: meta.procedure,
    requestId: meta.requestId,
    status: response.status,
    message: response.message,
    code: response.error?.code,
  };

  switch (response.status) {
    case "success":
      logger.info(fields, "rpc response");
      break;
    case "failed":
      logger.warn(fields, "rpc failed");
      break;
    case "error":
      logger.error(fields, "rpc error");
      break;
  }
}

type EnvelopeRun<TData> =
  | Promise<TData>
  | Promise<Result<TData>>
  | Promise<TimestateResponse<TData>>;

/**
 * Validates client `{ query, params, body }` with `inputDef.schema` (no throw).
 * Attaches `context.headers` (HTTP only) for handlers — do not use client-supplied auth headers.
 * Always returns `{ status, message, data, error }`.
 * Use `.input(inputDef.clientSchema)` on the procedure for oRPC client typing.
 */
export function runEnvelope<TInputDef extends RpcProcedureInputDef, TData>(
  context: TimestateRpcContext,
  meta: EnvelopeMeta,
  inputDef: TInputDef,
  rawInput: unknown,
  run: (
    request: RpcProcedureRequest<z.infer<TInputDef["schema"]> & RpcClientInput>,
  ) => Promise<TimestateResponse<TData>>,
): Promise<TimestateResponse<TData>>;
export function runEnvelope<TInputDef extends RpcProcedureInputDef, TData>(
  context: TimestateRpcContext,
  meta: EnvelopeMeta,
  inputDef: TInputDef,
  rawInput: unknown,
  run: (
    request: RpcProcedureRequest<z.infer<TInputDef["schema"]> & RpcClientInput>,
  ) => Promise<Result<TData>>,
): Promise<TimestateResponse<TData>>;
export function runEnvelope<TInputDef extends RpcProcedureInputDef, TData>(
  context: TimestateRpcContext,
  meta: EnvelopeMeta,
  inputDef: TInputDef,
  rawInput: unknown,
  run: (
    request: RpcProcedureRequest<z.infer<TInputDef["schema"]> & RpcClientInput>,
  ) => Promise<TData>,
): Promise<TimestateResponse<TData>>;
export async function runEnvelope<TInputDef extends RpcProcedureInputDef, TData>(
  context: TimestateRpcContext,
  meta: EnvelopeMeta,
  inputDef: TInputDef,
  rawInput: unknown,
  run: (
    request: RpcProcedureRequest<z.infer<TInputDef["schema"]> & RpcClientInput>,
  ) => EnvelopeRun<TData>,
): Promise<TimestateResponse<TData>> {
  const parsed = inputDef.schema.safeParse(rawInput);
  if (!parsed.success) {
    const response = withResponseMessage(meta.procedure, validationFailedFromZod(parsed.error));
    logTimestateResponse(context.logger, response, { ...meta, requestId: context.requestId });
    return response;
  }

  const request = {
    ...parsed.data,
    headers: context.headers,
  } as RpcProcedureRequest<z.infer<TInputDef["schema"]> & RpcClientInput>;

  let response: TimestateResponse<TData>;

  try {
    const output = await run(request);
    if (isTimestateResponse<TData>(output)) {
      response = output;
    } else if (
      typeof output === "object" &&
      output !== null &&
      "ok" in output &&
      "problem" in output &&
      isFail(output as Result<TData>)
    ) {
      response = problemToFailed((output as Extract<Result<TData>, { ok: false }>).problem);
    } else if (
      typeof output === "object" &&
      output !== null &&
      "ok" in output &&
      "value" in output &&
      isOk(output as Result<TData>)
    ) {
      response = success((output as { ok: true; value: TData }).value);
    } else {
      response = success(output as TData);
    }
  } catch (err) {
    const problem = fromUnknown(err);
    response = error(problem.message, { code: problem.code });
  }

  response = withResponseMessage(meta.procedure, response);
  logTimestateResponse(context.logger, response, { ...meta, requestId: context.requestId });
  return response;
}

export function unauthorizedResponse(
  context?: Pick<TimestateRpcContext, "localizeError">,
): TimestateResponse<never> {
  const fallback = "Unauthorized";
  const message = context?.localizeError("UNAUTHORIZED", fallback) ?? fallback;
  return failed(message, { code: ERROR_CODES.UNAUTHORIZED });
}
