# @timestate/feature/intl

Framework-independent **message catalogs**, locale constants, time zones, and `Intl` format presets. No React dependency — **`@timestate/web`** wraps **use-intl** via `buildUseIntlProviderProps` / `buildIntlConfigForPreferences`.

**Import:** `@timestate/feature/intl` · **Filter:** `@timestate/feature-intl`

## Layout

```text
src/messages/<locale>.json # BCP 47 filenames (en-IN, …)
src/intl.locales.ts        # supportedLocales, defaultLocale
src/intl.messages.ts       # getMessages, messageCatalogs
src/intl.profile.ts        # regional profile + buildIntlConfig
src/intl.preferences.ts    # displayPreferencesSchema, buildIntlConfigForPreferences
src/intl.use-intl.ts       # buildUseIntlProviderProps
src/intl.headers.ts        # resolveDisplayPreferencesFromHeaders, buildTimestateRequestHeaders
src/intl.localize.ts       # localizeErrorMessage (API envelope copy)
src/intl.request.ts        # createRequestIntl (api-host)
src/intl.formats.ts        # IntlFormatPresets (IN vs US)
src/intl.schema.ts         # supportedLocaleSchema (Zod)
```

Namespaces in JSON: `Common`, `Errors`, `Auth` — add module namespaces (e.g. `Bank`) when domains ship.

## Guides

[Internationalization](../../../docs/i18n.md)

## After changes

`pnpm --filter @timestate/feature-intl test` · repo root `pnpm verify`
