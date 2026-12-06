# Permissions (authorization policy)

Server-only **who may run which action** checks. Permission strings match action IDs from the [Actions](actions.md) registry (`permission` defaults to `id`, e.g. `create.bank`).

**Library:** [`@timestate/feature/permissions`](../src/feature/permissions/)

## Decisions

| Topic         | Choice                                                                        |
| ------------- | ----------------------------------------------------------------------------- |
| Permission ID | Same string as action `id` / `permission`                                     |
| Policy        | Static **roles** → permission sets (in-memory TypeScript)                     |
| Subject       | `id` + `roles[]` — from `resolveRpcUser` (Better Auth Admin `user.role`)      |
| Registry      | Optional `registry` validates role permissions at policy build time           |
| UI            | `capabilities(subject)` — union of permissions granted by the subject’s roles |
| Deny          | `forbiddenResponse()` → envelope `failed` with `code: "FORBIDDEN"`            |
| Persistence   | None for v1 — DB-backed roles can plug in later via a custom evaluator        |

Action definitions stay client-safe; **roles and policy live on the server** only.

## Define roles

```ts
import { createPermissionPolicy, defineRole } from "@timestate/feature/permissions";
import { appActionRegistry } from "./app-actions";

export const appPermissionPolicy = createPermissionPolicy({
  registry: appActionRegistry,
  roles: [defineRole("admin", ["create.bank", "list.bank"]), defineRole("viewer", ["list.bank"])],
});
```

## Check in handlers

```ts
if (!appPermissionPolicy.can(context.user, "create.bank")) {
  return forbiddenResponse(context);
}
```

Or `assertCan(user, "create.bank")` when throwing-style flow is preferred inside server-only code.

## Build order

1. [Actions](actions.md)
2. **Permissions** (this)
3. [Events](events.md)
4. [Audit](audit.md)

## Related

- [Errors](errors.md) — `UNAUTHORIZED` vs `FORBIDDEN`
- [Actions](actions.md) — action / permission IDs
