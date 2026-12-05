# Libraries

Choose `module` for business domain logic, `feature` for a single reusable capability, or `infra` for an infrastructure library. From the repo root, run `pnpm new:package <module|feature|infra> <kebab-name>`.

The [scaffolder](../scripts/repo-new-package.sh) creates a private ESM package, registers a subpath on the matching umbrella (`@timestate/module`, `@timestate/feature`, or `@timestate/infra`), and adds a matching `dependencies` entry on that umbrella (`workspace:*`) so `pnpm deploy` and Docker images include each library’s runtime deps. Consumers depend on the umbrella and import subpaths — for example `@timestate/module/billing-core` resolves to `dist/index.js` after build.

The sample export in `src/index.ts` holds the import path string. For `billing-core` under `module`, the workspace build name is `@timestate/module-billing-core` and apps import `@timestate/module/billing-core`.

| Layer      | Purpose                                               | Composes                |
| ---------- | ----------------------------------------------------- | ----------------------- |
| `packages` | Infra integrations (DB, Ollama HTTP, RPC builders, …) | —                       |
| `feature`  | One capability (forms, AI tools, object helpers, …)   | `packages`              |
| `module`   | Business domains (user, bank, profile, system, …)     | `features` + `packages` |

Modules wire oRPC procedures and business rules; they call **features** for shared capabilities and **packages** for low-level clients. See [oRPC](rpc.md).

## `src/feature/*` file names

Flat `src/` only — same rules as **`src/packages/*`**: one workspace, one capability, predictable paths.

Use **`<feature>.<role>.ts`**. Prefer the same role suffixes as packages where they fit:

| Suffix / role                 | Purpose                                         |
| ----------------------------- | ----------------------------------------------- |
| `.client`                     | Factory + runtime API for the capability        |
| `.types`                      | Shared TypeScript types (export via `index.ts`) |
| `.env`                        | Zod for feature-specific config (when needed)   |
| `.utils`                      | Shared helpers (only when needed)               |
| `.test` / `.integration.test` | Vitest next to the unit under test              |

Example: [feature/object-storage](../src/feature/object-storage/src/) — `object-storage.client.ts`, `object-storage.types.ts`.

`index.ts` re-exports the public API only. Each workspace has **`AGENTS.md`** at the package root.

## `src/module/*` layout

Business modules **nest by subdomain** under `src/` (for example `health/`, `ping/`, later `accounts/` under `bank/`).

Inside each component folder, nest procedure subdomains (`ok/`, `summary/`, …). **Prefix matches the folder you are in:**

| Location             | File pattern            | Example                                  |
| -------------------- | ----------------------- | ---------------------------------------- |
| Component root       | `<component>.<role>.ts` | `db.repository.ts`, `db.router.ts`       |
| `ok/` subfolder      | `ok.<role>.ts`          | `ok.schema.ts` … `ok.route.ts`           |
| `summary/` subfolder | `summary.<role>.ts`     | `summary.schema.ts` … `summary.route.ts` |

Shared IO for a component lives at the component root (e.g. `db/db.repository.ts`).

At the module root: **`<module>.router.ts`** (for example `health.router.ts`) and `index.ts` re-exports only.

Layering details: [oRPC](rpc.md#layering-per-feature). **Reference implementation:** [module/health](../src/module/health/) — copy its folder shape when adding components or a new module.

Each workspace has **`AGENTS.md`** at the package root (purpose, file map, verify filter, links).

### Adding a new module workspace

1. **Scaffold:** `pnpm new:package module <kebab-name>` (umbrella export + `workspace:*` dep on [module/package.json](../src/module/package.json)).
2. **Document first:** add or update the module’s **`AGENTS.md`**; add a guide under `docs/` and a row in [docs/README.md](README.md) if the module is user-facing.
3. **Layout:** nest by subdomain under `src/` (e.g. `accounts/`, `invoices/`). For each oRPC procedure group, use a subfolder (`ok/`, `summary/`, or domain names like `create/`). **File prefix = folder name** (table above).
4. **Layers per procedure:** `*.schema.ts` → `*.service.ts` → `*.controller.ts` → `*.route.ts`; shared IO in `<component>.repository.ts` at the component root. Routes only wire Zod `.input()` / `.output()` to the controller — see [oRPC layering](rpc.md#layering-per-feature).
5. **Mount:** export `<module>Router` from `index.ts`; register on Web in [app-router.ts](../src/apps/web/src/app-router.ts). Update Docker build paths if the image must compile the new workspace.
6. **Verify:** `pnpm --filter @timestate/module-<name> test` and repo root `pnpm verify`.

## `src/packages/*` file names

Flat `src/` only (no `types/` or `constants/` folders). Use **`<package>.<role>.ts`** so paths are predictable in grep and IDE tabs.

| Suffix / role                 | Purpose                                         |
| ----------------------------- | ----------------------------------------------- |
| `.client`                     | Factory + runtime API for the integration       |
| `.env`                        | Zod schemas for env vars                        |
| `.health`                     | Reachability / ping helpers (`Result<void>`)    |
| `.types`                      | Shared TypeScript types (export via `index.ts`) |
| `.constants`                  | Fixed strings (model names, defaults)           |
| `.utils`                      | Shared helpers (only when needed)               |
| `.schema`                     | Drizzle table definitions (`db` package)        |
| `.procedures`                 | oRPC procedure builders (`rpc` package)         |
| `.registry` / module catalog  | Action definitions (`actions` package)          |
| `.policy`                     | Role permission policy (`permissions` package)  |
| `.bus`                        | Domain event bus (`events` package)             |
| `.recorder` / `.memory`       | Audit log (`audit` package)                     |
| `.hub` / `.bridge`            | Realtime fan-out (`realtime` package)           |
| `.test` / `.integration.test` | Vitest next to the unit under test              |

`index.ts` re-exports the public API only — no logic. Reference layout: [packages/ollama](../src/packages/ollama/src/). Shared failure types: [packages/errors](../src/packages/errors/) — [Errors](errors.md). Action catalog: [packages/actions](../src/packages/actions/) — [Actions](actions.md). Authorization policy: [packages/permissions](../src/packages/permissions/) — [Permissions](permissions.md). Domain events: [packages/events](../src/packages/events/) — [Events](events.md). Audit log: [packages/audit](../src/packages/audit/) — [Audit](audit.md). Realtime hub: [packages/realtime](../src/packages/realtime/) — [Realtime](realtime.md).

Each package under `src/packages/<name>/` has an **`AGENTS.md`** at the package root (purpose, file map, verify filter, doc links). Update it when you change package scope or layout.

Replace the scaffold export and test with the library implementation. Add `"@timestate/module": "workspace:*"` (or `feature` / `infra`) to any consumer `package.json`. See [Workspace](workspace.md) and run [verification](verification.md). Shared tooling, Drizzle (`db`), pg-boss (`queue`), Ollama (`ollama`), and the S3 client (`storage`) under `src/packages/*` use `@timestate/packages/<name>` — see [Database](database.md), [Queue](queue.md), [Ollama](ollama.md), and [Object storage](object-storage.md).
