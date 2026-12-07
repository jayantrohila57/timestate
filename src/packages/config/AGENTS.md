# @timestate/packages/config

**One env manager** for apps: Zod + `.env` loading, typed `env.KEY` via `defineAppEnv`.

**Import:** `@timestate/packages/config` · **Filter:** `@timestate/packages-config`

## Layout (`src/`)

| File / folder                   | Role                                                                     |
| ------------------------------- | ------------------------------------------------------------------------ |
| `config.client.ts`              | `loadAppEnv`                                                             |
| `env.manager.ts`                | `defineAppEnv`                                                           |
| `apps/timestate-api.env.ts`     | `timestateApiEnvSchema`, `timestateApiEnv`                               |
| `apps/timestate-web.env.ts`     | `parseWebClientEnv` — `@timestate/packages-config/timestate-web`         |
| `apps/timestate-console.env.ts` | `parseConsoleClientEnv` — `@timestate/packages-config/timestate-console` |
| `apps/timestate-worker.env.ts`  | `workerEnv` — worker host env                                            |
| `apps/<app>.env.ts`             | Add one file per runnable app                                            |
| `config.types.ts`               | `LoadAppEnvOptions`                                                      |
| `index.ts`                      | Re-exports app env bundles + manager                                     |

Naming: [Libraries — packages file names](../../../docs/libraries.md#srcpackages-file-names).

## Guides

[Environment](../../../docs/environment.md) · [Libraries](../../../docs/libraries.md)

## After changes

`pnpm --filter @timestate/packages-config test` · repo root `pnpm verify`
