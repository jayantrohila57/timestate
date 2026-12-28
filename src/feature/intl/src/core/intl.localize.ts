import type { DisplayPreferences } from "./intl.preferences.js";

import { ERROR_CODES } from "@timestate/packages-errors";

import { getMessages } from "./intl.messages.js";

const errorCodeToMessageKey: Record<string, keyof MessageCatalogErrors> = {
  [ERROR_CODES.UNAUTHORIZED]: "unauthorized",
  [ERROR_CODES.FORBIDDEN]: "forbidden",
  [ERROR_CODES.AUTH_REJECTED]: "authRejected",
  [ERROR_CODES.RATE_LIMITED]: "rateLimited",
  [ERROR_CODES.VALIDATION_FAILED]: "validationFailed",
  [ERROR_CODES.AUTH_UNAVAILABLE]: "authUnavailable",
  [ERROR_CODES.UNEXPECTED]: "unexpected",
  [ERROR_CODES.NETWORK_ERROR]: "unexpected",
  [ERROR_CODES.MALFORMED_RESPONSE]: "unexpected",
};

type MessageCatalogErrors = {
  unauthorized: string;
  forbidden: string;
  authRejected: string;
  rateLimited: string;
  validationFailed: string;
  authUnavailable: string;
  unexpected: string;
};

/**
 * Map a stable RPC `error.code` to catalog copy under `Errors.*`.
 * Unknown codes keep the English fallback (logs, third-party clients).
 */
export function localizeErrorMessage(
  preferences: DisplayPreferences,
  code: string,
  fallback: string,
): string {
  const key = errorCodeToMessageKey[code];
  if (!key) {
    return fallback;
  }
  const errors = getMessages(preferences.locale).Errors as MessageCatalogErrors;
  return errors[key] ?? fallback;
}
