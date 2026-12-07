import { buildTimestateRequestHeaders, type DisplayPreferences } from "@timestate/feature-intl";

export function apiRequestHeaders(preferences: DisplayPreferences): Record<string, string> {
  return buildTimestateRequestHeaders(preferences);
}
