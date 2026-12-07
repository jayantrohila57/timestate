# Bank domain (planning contract)

First business domain module. **Phase 2** implements create/list over Postgres in a test host; **Phase 4** optional fixture HTTP in `@timestate/timestate-web`; **production** mounts `bank.*` on `timestate-api` and the web SPA calls `bank/list` and `bank/create` via `timestateRpcCall`.

## Record shape

| Field       | Type   | Notes                      |
| ----------- | ------ | -------------------------- |
| `id`        | string | Server-generated (text id) |
| `name`      | string | 1–200 characters, trimmed  |
| `ownerId`   | string | Creating user id           |
| `createdAt` | string | UTC ISO-8601 instant       |

## Procedures (RPC) and REST (Phase 2)

| Action ID     | Auth         | REST (opt-in) | Body / response                |
| ------------- | ------------ | ------------- | ------------------------------ |
| `list.bank`   | Signed in    | `GET /banks`  | `data: { items: Bank[] }`      |
| `create.bank` | `admin` role | `POST /banks` | body `{ name }` → `data: Bank` |

All responses use the standard [envelope](errors.md): `{ status, message, data, error }`.

### List scoping

| Role      | `list.bank`             | Rows returned                        |
| --------- | ----------------------- | ------------------------------------ |
| Anonymous | Denied (`UNAUTHORIZED`) | —                                    |
| `viewer`  | Allowed                 | Banks where `ownerId` = current user |
| `admin`   | Allowed                 | All banks                            |

### Create permission

| Role      | `create.bank`  |
| --------- | -------------- |
| Anonymous | `UNAUTHORIZED` |
| `viewer`  | `FORBIDDEN`    |
| `admin`   | Allowed        |

Invalid input returns `failed` with `error.code: VALIDATION_FAILED` and optional `error.details` (Zod issues via `runEnvelope` — [Errors](errors.md)).

## Web client (production)

| Piece      | Location                                                                                     |
| ---------- | -------------------------------------------------------------------------------------------- |
| RPC client | `src/apps/timestate-web/src/lib/bank-api.ts` → `bank/list`, `bank/create`                    |
| Auth       | Session cookie on `VITE_API_ORIGIN`; create requires Better Auth `admin` role on `user.role` |
| Query keys | `bankQueryKey(locale, sessionUserId)` invalidates with auth session                          |

Assign `admin` (comma-separated with `viewer` if needed) on the API user record for create; `viewer` can list only owned banks.

## Phase 4 fixture HTTP (optional dev)

Enable with **`VITE_ENABLE_BANK_FIXTURE=true`** (Vite plugin + role switcher). Production builds omit the plugin unless that flag is set at build time.

Independent UI work without the API can use an in-process store behind:

| Method | Path                  | Behaviour             |
| ------ | --------------------- | --------------------- |
| `GET`  | `/api/_fixture/banks` | Scoped list           |
| `POST` | `/api/_fixture/banks` | Create when permitted |

Fixture identity (not production auth) uses the **same header names** as the Phase 2 bank test host:

| Header                 | Role                                      |
| ---------------------- | ----------------------------------------- |
| `x-fixture-user-id`    | User id (e.g. `fixture-admin`)            |
| `x-fixture-user-roles` | Comma-separated roles (`admin`, `viewer`) |

Send [locale headers](i18n.md#api-requests-locale-aware-messages) on requests so copy matches the active route. The browser role switcher on bank screens sets these headers through session storage.

Implementation: `src/apps/timestate-web/src/fixture/bank-fixture-handler.ts` · Zod types and schemas from `@timestate/module-bank/schemas` (re-exports `create.schema.ts`, `list.schema.ts`).

## Events and audit (Phase 2+)

| Kind   | Id             | When                      |
| ------ | -------------- | ------------------------- |
| Action | `create.bank`  | Successful create (audit) |
| Action | `list.bank`    | List (no audit flag)      |
| Event  | `bank.created` | After successful create   |

## Phase 2 verification

`pnpm --filter @timestate/module-bank test` runs Postgres integration against `timestate_bank_test` on port **4003** (created automatically). Set `BANK_INTEGRATION_URL` to override. Tests skip when the server is down.

## Related

- [Actions](actions.md) · [Permissions](permissions.md) · [Web app](web-app.md) · [Internationalization](i18n.md)
