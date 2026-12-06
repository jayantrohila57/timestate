# @timestate/packages/fastify

Fastify HTTP server factory and listen helper. No oRPC or app routes — host apps register plugins after `createFastifyServer`.

**Import:** `@timestate/packages/fastify` · **Filter:** `@timestate/packages-fastify`

## Layout (`src/`)

| File                | Role                                 |
| ------------------- | ------------------------------------ |
| `fastify.client.ts` | `createFastifyServer`                |
| `fastify.listen.ts` | `listenFastify`                      |
| `fastify.env.ts`    | `fastifyListenEnvSchema` (`PORT`, …) |
| `fastify.types.ts`  | Options types                        |
| `index.ts`          | Re-exports only                      |

Naming: [Libraries — packages file names](../../../docs/libraries.md#srcpackages-file-names).

## Guides

[Fastify](../../../docs/fastify.md) · [Libraries](../../../docs/libraries.md)

## After changes

`pnpm --filter @timestate/packages-fastify test` · repo root `pnpm verify`
