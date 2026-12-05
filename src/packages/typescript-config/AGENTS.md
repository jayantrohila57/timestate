# @timestate/packages/typescript-config

Shared `tsconfig` JSON only — no `src/` or build step.

**Import:** `@timestate/packages/typescript-config/app.json` | `library.json` · **Filter:** `@timestate/packages-typescript-config`

| File                        | Use                                                              |
| --------------------------- | ---------------------------------------------------------------- |
| `app.json`                  | `src/apps/*`                                                     |
| `library.json`              | `packages/*`, `module/*`, `feature/*` (composite + declarations) |
| `base.json` / `strict.json` | Extended by the above                                            |

## Guides

[TypeScript](../../../docs/typescript.md) · [Libraries](../../../docs/libraries.md)

## After changes

Consumers: `pnpm --filter <package> check-types` · repo root `pnpm verify`
