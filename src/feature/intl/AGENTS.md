# @timestate/feature/intl

Shared next-intl **message catalogs** and locale constants. No `next-intl` dependency here — the Next app will call `getMessages(locale)` in its i18n request config.

**Import:** `@timestate/feature/intl` · **Filter:** `@timestate/feature-intl`

## Layout

```text
src/messages/<locale>.json # BCP 47 filenames (en-IN, …)
src/intl.locales.ts        # supportedLocales, defaultLocale
src/intl.messages.ts       # getMessages, messageCatalogs
src/intl.profile.ts        # regional profile + buildNextIntlRequestConfig
src/intl.formats.ts        # date/number/currency presets (IN vs US)
src/intl.schema.ts         # supportedLocaleSchema (Zod)
```

Namespaces in JSON: `Common`, `Errors`, `Auth` — add module namespaces (e.g. `Bank`) when domains ship.

## Guides

[Internationalization](../../../docs/i18n.md)

## After changes

`pnpm --filter @timestate/feature-intl test` · repo root `pnpm verify`
