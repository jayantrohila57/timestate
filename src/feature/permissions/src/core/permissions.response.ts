import type { TimestateResponse } from "@timestate/packages-errors";

import { failed } from "@timestate/packages-errors";

import { PERMISSION_FORBIDDEN_CODE } from "./permissions.constants.js";

export function forbiddenResponse(
  context?: { localizeError?: (code: string, fallback: string) => string },
  message = "Forbidden",
): TimestateResponse<never> {
  const localized = context?.localizeError?.(PERMISSION_FORBIDDEN_CODE, message) ?? message;
  return failed(localized, { code: PERMISSION_FORBIDDEN_CODE });
}
