import type { TimestateResponse } from "@timestate/packages-errors";
import { failed } from "@timestate/packages-errors";
import { PERMISSION_FORBIDDEN_CODE } from "./permissions.constants.js";

export function forbiddenResponse(message = "Forbidden"): TimestateResponse<never> {
  return failed(message, { code: PERMISSION_FORBIDDEN_CODE });
}
