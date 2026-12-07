# `src/packages` umbrella

Install/configure integrations and shared non-business primitives. Each child workspace has its own **`AGENTS.md`**.

**Import:** `@timestate/packages/<name>` · **Filter:** `@timestate/packages-<name>`

## Utils vs domain packages

| Need                                                   | Package                                                               |
| ------------------------------------------------------ | --------------------------------------------------------------------- |
| Pure helpers (string split, duplicate id in a list, …) | **`utils`** — one `utils.<concern>.ts` per concern, no business rules |
| Dates / zones                                          | **`time`**                                                            |
| Files (MIME, validation, streams)                      | **`files`**                                                           |
| Result / envelope / stable error codes                 | **`errors`** (`errors.codes.ts`)                                      |
| Crypto                                                 | **`crypto`**                                                          |

Do not add business logic to **`utils`**. Module and feature code keep domain helpers locally.

## Constants

- **Cross-cutting envelope codes** — `packages/errors/src/errors.codes.ts` (`ERROR_CODES`).
- **Integration defaults** — `<package>.constants.ts` next to that package (e.g. `files.constants.ts`, `ollama.constants.ts`).
- **Business catalogs** — module or feature `*.constants.ts` (action/event ID patterns, auth route prefix, …).

There is no separate `@timestate/packages-constants` workspace unless many unrelated packages need the same literal; prefer the closest package file above.

## After changes

`pnpm verify` from the repo root. See [Libraries](../../docs/libraries.md).
