# Libraries

Choose `module` for domain logic, `feature` for a feature package, or `infra` for an infrastructure library. From the repo root, run `pnpm new:package <module|feature|infra> <kebab-name>`.

The [scaffolder](../scripts/new-package.sh) creates a private ESM package, registers a subpath on the matching umbrella (`@timestate/module`, `@timestate/feature`, or `@timestate/infra`), and adds a matching `dependencies` entry on that umbrella (`workspace:*`) so `pnpm deploy` and Docker images include each library’s runtime deps. Consumers depend on the umbrella and import subpaths — for example `@timestate/module/billing-core` resolves to `dist/index.js` after build.

The sample export in `src/index.ts` holds the import path string. For `billing-core` under `module`, the workspace build name is `@timestate/module-billing-core` and apps import `@timestate/module/billing-core`.

Domain RPC modules use layered files (`*.route.ts`, `*.controller.ts`, `*.service.ts`, `*.repository.ts`, `*.schema.ts`); see [oRPC](rpc.md).

Replace the scaffold export and test with the library implementation. Add `"@timestate/module": "workspace:*"` (or `feature` / `infra`) to any consumer `package.json`. See [Workspace](workspace.md) and run [verification](verification.md). Shared tooling, Drizzle (`db`), pg-boss (`queue`), Ollama (`ollama`), and the S3 client (`storage`) under `src/packages/*` use `@timestate/packages/<name>` — see [Database](database.md), [Queue](queue.md), [Ollama](ollama.md), and [Object storage](object-storage.md).
