# Libraries

Choose **`module`** for business domain logic, **`feature`** for shared non-business capabilities, or **`infra`** for DevOps-only assets. From the repo root, run `pnpm new:package <module|feature|infra> <kebab-name>`.

The [scaffolder](../scripts/repo-new-package.sh) registers each workspace on the matching umbrella (`@timestate/module`, `@timestate/feature`, or `@timestate/infra`) with `workspace:*` dependencies for `pnpm deploy` and Docker images.

## Layer model

| Layer          | Purpose                                                                                | Examples                                                                                                                  |
| -------------- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| **`packages`** | **Install, configure, init** external systems — clients, env, migrations, health pings | `db`, `storage`, `queue`, `ollama`, `logger`, **`config`** (`defineAppEnv`, per-app env in `config/src/apps/`), `fastify` |
| **`feature`**  | **Not business**, reusable anywhere — logic built on packages                          | `auth`, `api-host`, `actions`, `permissions`, `events`, `audit`, `realtime`, `object-storage`                             |
| **`module`**   | **Business** domains — routes, services, repositories, module-specific catalogs        | `health`, future `bank`                                                                                                   |
| **`apps`**     | Screens and entrypoints — compose **modules** (thin glue)                              | `web`, `worker`                                                                                                           |

Also in **`packages`**: **`errors`** and **`rpc`** — RPC/envelope contracts and ORPC wiring used by integrations and modules (no separate “install”, but they sit below features in the dependency graph).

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

## `src/feature/*` file names

Flat `src/` only. Use **`<feature>.<role>.ts`** (same suffix ideas as packages where they fit):

| Suffix / role                                  | Purpose                                  |
| ---------------------------------------------- | ---------------------------------------- |
| `.client`                                      | Factory + runtime API                    |
| `.types`                                       | Shared types                             |
| `.schema`                                      | Zod definitions                          |
| `.registry` / `.policy` / `.bus` / `.recorder` | Domain mechanics (see existing features) |
| `.test`                                        | Vitest next to the unit under test       |

Examples: [feature/object-storage](../src/feature/object-storage/src/), [feature/actions](../src/feature/actions/src/).

Each workspace has **`AGENTS.md`** at the package root.

## `src/module/*` layout

Business modules **nest by subdomain** under `src/` (e.g. `health/`, later `bank/accounts/`).

| Location            | File pattern            | Example                            |
| ------------------- | ----------------------- | ---------------------------------- |
| Component root      | `<component>.<role>.ts` | `db.repository.ts`, `db.router.ts` |
| Procedure subfolder | `<procedure>.<role>.ts` | `ok.route.ts`, `ok.service.ts`     |

Module root: **`<module>.router.ts`** and `index.ts`. Reference: [module/health](../src/module/health/). See [oRPC layering](rpc.md#layering-per-feature).

### Adding a module

1. `pnpm new:package module <kebab-name>`
2. Document in **`AGENTS.md`** and [docs/README.md](README.md) when user-facing
3. Add `*.actions.ts` / event catalogs when the domain needs them
4. Mount the module router on the host app’s `appRouter` when you add a package under `src/apps/`
5. `pnpm verify`

## `src/packages/*` file names

Only **integrations** and shared RPC/error tooling. Flat `src/` with **`<package>.<role>.ts`**:

| Suffix        | Purpose                       |
| ------------- | ----------------------------- |
| `.client`     | Factory + runtime API         |
| `.env`        | Env Zod                       |
| `.health`     | Reachability (`Result<void>`) |
| `.schema`     | Drizzle tables (`db`)         |
| `.procedures` | oRPC builders (`rpc`)         |

Reference: [packages/ollama](../src/packages/ollama/src/), [packages/db](../src/packages/db/), [packages/fastify](../src/packages/fastify/src/).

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

| Topic                       | Guide                                                                       |
| --------------------------- | --------------------------------------------------------------------------- |
| Errors / RPC envelope       | [Errors](errors.md), [oRPC](rpc.md)                                         |
| Database                    | [Database](database.md)                                                     |
| Crypto (hash, HMAC, tokens) | [Crypto](crypto.md)                                                         |
| Date / time utilities       | [Time](time.md)                                                             |
| File utilities (no storage) | [Files](files.md)                                                           |
| Queue, Ollama, storage      | [Queue](queue.md), [Ollama](ollama.md), [Object storage](object-storage.md) |
| Fastify HTTP host           | [Fastify](fastify.md)                                                       |

Run [verification](verification.md) after moving or adding libraries.
