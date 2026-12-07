# Libraries

Choose **`module`** for business domain logic, **`feature`** for shared non-business capabilities, or **`infra`** for DevOps-only assets. From the repo root, run `pnpm new:package <module|feature|infra> <kebab-name>`.

The [scaffolder](../scripts/repo-new-package.sh) registers each workspace on the matching umbrella (`@timestate/module`, `@timestate/feature`, or `@timestate/infra`) with `workspace:*` dependencies for `pnpm deploy` and Docker images.

## Layer model

| Layer          | Purpose                                                                                | Examples                                                                                                                               |
| -------------- | -------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| **`packages`** | **Install, configure, init** external systems — clients, env, migrations, health pings | `db`, `storage`, `queue`, `ollama`, `logger`, **`utils`**, **`config`** (`defineAppEnv`, per-app env in `config/src/apps/`), `fastify` |
| **`feature`**  | **Not business**, reusable anywhere — logic built on packages                          | `auth`, `api-host`, `actions`, `permissions`, `events`, `audit`, `realtime`, `object-storage`                                          |
| **`module`**   | **Business** domains — routes, services, repositories, module-specific catalogs        | `health`, `bank` ([contract](bank.md))                                                                                                 |
| **`apps`**     | Screens and entrypoints — compose **modules** (thin glue)                              | `web`, `worker`                                                                                                                        |

Also in **`packages`**: **`errors`** (including `ERROR_CODES`), **`utils`** (non-business helpers), and **`rpc`** — RPC/envelope contracts and ORPC wiring used by integrations and modules (no separate “install”, but they sit below features in the dependency graph).

### Dependency direction (hard rule)

```text
apps  →  modules, features, packages   (prefer modules for business UI)
modules  →  features, packages
features  →  packages only
packages  →  other packages (e.g. db uses errors for Result)

❌ never: feature → module
❌ never: package → feature or module
```

The **default** stack is `app → module → feature → package`. **Exceptions** are allowed for small, non-domain glue (e.g. a one-off upload route may call `feature/object-storage` or `packages/storage` without a full module). Do not import a **module** from a feature or package.

### Multi-app sharing

Define actions, permissions, events, and business procedures **once** per layer. Multiple apps mount the same modules and reuse the same feature libraries — avoid redefining catalogs per app.

### Business catalogs live in modules

Features provide **machinery** (`defineModuleActions`, `createPermissionPolicy`, `createEventBus`, …). Each **module** owns its **data**: e.g. `bank.actions.ts`, `bank.events.ts`, routers, and permission role maps for that domain. Apps bootstrap by merging module catalogs at startup.

### Layering shape (consistent idea)

| Layer       | Typical flow                                              |
| ----------- | --------------------------------------------------------- |
| **Module**  | route/controller → service → repository                   |
| **Feature** | public API → core logic → adapter to a **package** client |
| **Package** | env + client + health (+ schema for DB)                   |

## `src/feature/*` layout

Nest by **role folder** under `src/`. Keep **`<feature>.<role>.ts`** filenames inside each folder (same suffix ideas as packages).

| Folder          | Purpose                                                     |
| --------------- | ----------------------------------------------------------- |
| **`api/`**      | RPC routers, MCP exposure, HTTP/header adapters             |
| **`core/`**     | Registry, bus, policy, recorder, clients, runtime factories |
| **`schema/`**   | Zod definitions                                             |
| **`types/`**    | Shared types only                                           |
| **`adapters/`** | Drizzle/memory/test doubles (audit, …)                      |
| **`probe/`**    | Optional sub-capability (e.g. queue-jobs probe)             |

Root: **`index.ts`** re-exports the public API only. Vitest `*.test.ts` stays next to the unit under test.

Examples: [feature/actions](../src/feature/actions/src/) (`core/`, `api/`, `schema/`), [feature/auth](../src/feature/auth/src/), [feature/object-storage](../src/feature/object-storage/src/) (generic S3 helpers only — no domain uploads).

Each workspace has **`AGENTS.md`** at the package root.

## `src/module/*` layout

Business modules **nest by subdomain** under `src/` (e.g. `health/`, later `bank/accounts/`).

| Location            | File pattern            | Example                            |
| ------------------- | ----------------------- | ---------------------------------- |
| Component root      | `<component>.<role>.ts` | `db.repository.ts`, `db.router.ts` |
| Procedure subfolder | `<procedure>.<role>.ts` | `ok.route.ts`, `ok.service.ts`     |

Module root: **`<module>.router.ts`**, **`index.ts`**, plus **`\<module>.constants.ts`** (procedure ids, validation keys, domain roles) and **`\<module>.utils.ts`** (domain-only helpers — never shared `packages/utils`). Reference: [module/health](../src/module/health/), [module/bank](../src/module/bank/). See [oRPC layering](rpc.md#layering-per-feature).

### MCP modules (`src/module/mcp/`)

MCP-specific business submodules live under **`src/module/mcp/<submodule>/`** (workspace `@timestate/module-mcp-<submodule>`). The umbrella [`@timestate/module-mcp`](../src/module/mcp/package.json) re-exports `@timestate/module/mcp/fixture` today; add more subpackages (e.g. `bank/`) the same way. Shared MCP HTTP wiring stays in [`@timestate/packages/mcp`](../src/packages/mcp/).

### Adding a module

1. `pnpm new:package module <kebab-name>`
2. Document in **`AGENTS.md`** and [docs/README.md](README.md) when user-facing
3. Add `*.actions.ts` / event catalogs when the domain needs them
4. Mount the module router on the host app’s `appRouter` when you add a package under `src/apps/`
5. `pnpm verify`

## `src/packages/*` file names

Only **integrations** and shared RPC/error tooling. Flat `src/` with **`<package>.<role>.ts`**:

| Suffix        | Purpose                                                                                    |
| ------------- | ------------------------------------------------------------------------------------------ |
| `.client`     | Factory + runtime API                                                                      |
| `.env`        | Env Zod                                                                                    |
| `.health`     | Reachability (`Result<void>`)                                                              |
| `.schema`     | Drizzle tables (`db`) — one `db.<domain>.schema.ts` per table group; barrel `db.schema.ts` |
| `.procedures` | oRPC builders (`rpc`)                                                                      |
| `.constants`  | Package-local non-business literals (`files.constants.ts`, `ollama.constants.ts`, …)       |
| `utils.*`     | One `utils.<concern>.ts` per helper topic in **`packages/utils`** (no business rules)      |

Stable RPC / envelope **`error.code`** strings live in **`packages/errors/src/errors.codes.ts`** (`ERROR_CODES`). Business-only codes stay in the owning module or feature `*.constants.ts`.

Reference: [packages/utils](../src/packages/utils/src/), [packages/ollama](../src/packages/ollama/src/), [packages/db](../src/packages/db/), [packages/fastify](../src/packages/fastify/src/). Package umbrella rules: [packages/AGENTS.md](../src/packages/AGENTS.md).

## Feature guides (non-business)

| Topic                  | Guide                               | Code                                                     |
| ---------------------- | ----------------------------------- | -------------------------------------------------------- |
| Action IDs             | [Actions](actions.md)               | [feature/actions](../src/feature/actions/)               |
| Permissions            | [Permissions](permissions.md)       | [feature/permissions](../src/feature/permissions/)       |
| Events                 | [Events](events.md)                 | [feature/events](../src/feature/events/)                 |
| Audit                  | [Audit](audit.md)                   | [feature/audit](../src/feature/audit/)                   |
| Realtime               | [Realtime](realtime.md)             | [feature/realtime](../src/feature/realtime/)             |
| Object storage helpers | [Object storage](object-storage.md) | [feature/object-storage](../src/feature/object-storage/) |
| Auth (Better Auth)     | [Auth](auth.md)                     | [feature/auth](../src/feature/auth/)                     |
| UI locales             | [Internationalization](i18n.md)     | [feature/intl](../src/feature/intl/)                     |

## Package guides (integrations)

| Topic                          | Guide                                                                             |
| ------------------------------ | --------------------------------------------------------------------------------- |
| Errors / RPC envelope          | [Errors](errors.md), [oRPC](rpc.md)                                               |
| Database                       | [Database](database.md)                                                           |
| Crypto (hash, HMAC, tokens)    | [Crypto](crypto.md)                                                               |
| Date / time utilities          | [Time](time.md)                                                                   |
| File utilities (no storage)    | [Files](files.md)                                                                 |
| Generic helpers (non-business) | `@timestate/packages/utils` — see [packages/AGENTS.md](../src/packages/AGENTS.md) |
| Queue, Ollama, storage         | [Queue](queue.md), [Ollama](ollama.md), [Object storage](object-storage.md)       |
| Fastify HTTP host              | [Fastify](fastify.md)                                                             |

Run [verification](verification.md) after moving or adding libraries.
