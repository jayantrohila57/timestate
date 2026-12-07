import { buildTimestateRequestHeaders, type DisplayPreferences } from "@timestate/feature-intl";

/** HTTP headers to attach to API calls so responses can use the active UI locale. */
export function apiRequestHeaders(preferences: DisplayPreferences): Record<string, string> {
  return buildTimestateRequestHeaders(preferences);
}
