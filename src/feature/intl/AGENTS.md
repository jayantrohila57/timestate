# @timestate/feature/intl

Framework-independent **message catalogs**, locale constants, time zones, and `Intl` format presets. No React dependency — **`@timestate/timestate-web`** wraps **use-intl** via `buildUseIntlProviderProps` / `buildIntlConfigForPreferences`.

**Import:** `@timestate/feature/intl` · **Filter:** `@timestate/feature-intl`

## Layout (`src/`)

| Folder           | Role                                             |
| ---------------- | ------------------------------------------------ |
| `core/`          | catalogs, profile, preferences, formats, request |
| `core/messages/` | locale JSON catalogs                             |
| `api/`           | HTTP header helpers                              |
| `schema/`        | `supportedLocaleSchema`                          |
| `types/`         | `MessageCatalog`                                 |

Namespaces in JSON: `Common`, `Errors`, `Auth` — add module namespaces (e.g. `Bank`) when domains ship.

## Guides

[Internationalization](../../../docs/i18n.md) · [Libraries](../../../docs/libraries.md#srcfeature-layout)

## After changes

`pnpm --filter @timestate/feature-intl test` · repo root `pnpm verify`
