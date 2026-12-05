# Libraries

Choose `module` for domain logic, `feature` for a feature package, or `infra` for an infrastructure library. From the repo root, run `pnpm new:package <module|feature|infra> <kebab-name>`.

The [scaffolder](../scripts/new-package.sh) creates a private ESM package, registers a subpath on the matching umbrella (`@timestate/module`, `@timestate/feature`, or `@timestate/infra`), and adds a matching `dependencies` entry on that umbrella (`workspace:*`) so `pnpm deploy` and Docker images include each library’s runtime deps. Consumers depend on the umbrella and import subpaths — for example `@timestate/module/billing-core` resolves to `dist/index.js` after build.

The sample export in `src/index.ts` holds the import path string. For `billing-core` under `module`, the workspace build name is `@timestate/module-billing-core` and apps import `@timestate/module/billing-core`.

Domain RPC modules use layered files (`*.route.ts`, `*.controller.ts`, `*.service.ts`, `*.repository.ts`, `*.schema.ts`); see [oRPC](rpc.md).

## `src/packages/*` file names

Flat `src/` only (no `types/` or `constants/` folders). Use **`<package>.<role>.ts`** so paths are predictable in grep and IDE tabs.

| Suffix / role                 | Purpose                                         |
| ----------------------------- | ----------------------------------------------- |
| `.client`                     | Factory + runtime API for the integration       |
| `.env`                        | Zod schemas for env vars                        |
| `.health`                     | Reachability / ping helpers                     |
| `.types`                      | Shared TypeScript types (export via `index.ts`) |
| `.constants`                  | Fixed strings (model names, defaults)           |
| `.utils`                      | Shared helpers (only when needed)               |
| `.schema`                     | Drizzle table definitions (`db` package)        |
| `.procedures`                 | oRPC procedure builders (`rpc` package)         |
| `.test` / `.integration.test` | Vitest next to the unit under test              |

`index.ts` re-exports the public API only — no logic. Reference layout: [packages/ollama](../src/packages/ollama/src/).

Each package under `src/packages/<name>/` has an **`AGENTS.md`** at the package root (purpose, file map, verify filter, doc links). Update it when you change package scope or layout.

Replace the scaffold export and test with the library implementation. Add `"@timestate/module": "workspace:*"` (or `feature` / `infra`) to any consumer `package.json`. See [Workspace](workspace.md) and run [verification](verification.md). Shared tooling, Drizzle (`db`), pg-boss (`queue`), Ollama (`ollama`), and the S3 client (`storage`) under `src/packages/*` use `@timestate/packages/<name>` — see [Database](database.md), [Queue](queue.md), [Ollama](ollama.md), and [Object storage](object-storage.md).
