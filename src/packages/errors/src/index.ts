export type {
  InferRpcProcedureInput,
  RpcClientInput,
  RpcProcedureInputDef,
  RpcProcedureRequest,
} from "./errors.request.js";
export type { RpcError, TimestateResponse, TimestateStatus } from "./errors.response.js";
export type { Result, TimestateProblem } from "./errors.types.js";

export { tryAsync } from "./errors.catch.js";
export { ERROR_CODES, type TimestateErrorCode } from "./errors.codes.js";
export {
  fromUnknown,
  okOrProblemSchema,
  timestateProblemSchema,
  toProblem,
} from "./errors.problem.js";
export { getRpcInputShape, rpcProcedureInput } from "./errors.request.js";
export {
  error,
  failed,
  isTimestateResponse,
  success,
  timestateResponseSchema,
  timestateStatusSchema,
} from "./errors.response.js";
export { fail, isFail, isOk, ok } from "./errors.result.js";
export { parseInput, problemToFailed, validationFailedFromZod } from "./errors.validation.js";
