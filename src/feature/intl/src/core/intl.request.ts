import type { DisplayPreferences } from "./intl.preferences.js";

import {
  buildTimestateRequestHeaders,
  resolveDisplayPreferencesFromHeaders,
} from "../api/intl.headers.js";
import { localizeErrorMessage } from "./intl.localize.js";

export type RequestIntl = {
  display: DisplayPreferences;
  localizeError: (code: string, fallback: string) => string;
};

/** Per-request intl helpers for API hosts (oRPC / REST). */
export function createRequestIntl(headers: Readonly<Record<string, string>>): RequestIntl {
  const display = resolveDisplayPreferencesFromHeaders(headers);
  return {
    display,
    localizeError: (code, fallback) => localizeErrorMessage(display, code, fallback),
  };
}

export { buildTimestateRequestHeaders, resolveDisplayPreferencesFromHeaders };
