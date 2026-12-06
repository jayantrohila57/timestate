import { getMessages } from "./intl.messages.js";
import type { DisplayPreferences } from "./intl.preferences.js";

const errorCodeToMessageKey: Record<string, keyof MessageCatalogErrors> = {
  UNAUTHORIZED: "unauthorized",
  FORBIDDEN: "forbidden",
};

type MessageCatalogErrors = {
  unauthorized: string;
  forbidden: string;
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
