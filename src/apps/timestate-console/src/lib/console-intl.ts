import { defaultDisplayPreferences, defaultLocale } from "@timestate/feature-intl";

/** Fixed display preferences for operator API calls until the console gets locale UI. */
export const consoleApiPreferences = defaultDisplayPreferences(defaultLocale);
