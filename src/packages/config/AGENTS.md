# @timestate/packages/config

App-local `.env` loading + Zod validation (`loadAppEnv`). Not shared env variable names — those live in each app’s `env.ts`.

**Import:** `@timestate/packages/config` · **Filter:** `@timestate/packages-config`

## Layout (`src/`)

| File               | Role                |
| ------------------ | ------------------- |
| `config.client.ts` | `loadAppEnv`        |
| `config.types.ts`  | `LoadAppEnvOptions` |
| `index.ts`         | Re-exports only     |

Naming: [Libraries — packages file names](../../../docs/libraries.md#srcpackages-file-names).

## Guides

[Environment](../../../docs/environment.md) · [Libraries](../../../docs/libraries.md)

## After changes

`pnpm --filter @timestate/packages-config test` · repo root `pnpm verify`
