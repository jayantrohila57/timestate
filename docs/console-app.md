# Console app (`@timestate/timestate-console`)

Operator **admin SPA** under `src/apps/timestate-console`: React 19, Vite, TanStack Router + Query, Tailwind v4. Calls the same [`@timestate/timestate-api`](timestate-api.md) as the product web app; no server-side domain logic in the console package.

## Architecture

```text
Browser → @timestate/timestate-console (port 4007)
              fetch(credentials) → @timestate/timestate-api (port 4001) /api/rpc
```

Set **`TIMESTATE_CONSOLE_ORIGIN`** on the API (default `http://localhost:4007`) alongside **`TIMESTATE_WEB_ORIGIN`** for CORS and Better Auth — see [Auth](auth.md#browser-spa-cross-origin).

## Route map and scope

- Sign-in is centralized in the separate Timestate Auth SPA (port 4008); the Console only uses the shared auth session and sign-out procedures.
- A pathless `_admin` route owns the shared Shell Kit, session revalidation and sign-out. All descendants require an active admin role. An anonymous deep link redirects to the central Auth SPA with the validated absolute Console return URL; non-admin users redirect to forbidden. The legacy Console sign-in URL redirects to Auth, while forbidden remains outside the protected shell.
- Within the protected layout the sidebar has three primary destinations: **Dashboard**, **Management**, and **System**. Management and System each own a route-backed secondary tab layout, with localized title and description, active tab by URL prefix, and nested page Outlet. Dashboard remains standalone. Management defaults to Users and System defaults to Audits. System contains Audits and Health only; statistics belong in the Dashboard and relevant listing KPIs rather than a separate page.
- Existing standalone operator URLs are retained as redirect-only aliases under the protected parent, including dynamic identifiers and query/hash state. No duplicate rendered pages or shells. App files are route composition and bootstrap libraries only, shared shell primitives provide presentation, and authentication-owned account presentation lives in the auth domain.
- Operator pages use domain-owned presentation, typed Query Kit hooks, actor-scoped cache keys. Until the planned Table, Toolbar, Filter and Pagination kits are available, the user, session and audit pages show a clearly labelled first-page preview only. Privileged mutations require explicit confirmation, remain subject to the API guards and refresh related query domains. Roles are immutable registry definitions; no unsupported administrative features are exposed.

| Canonical path                       | Purpose                                                          |
| ------------------------------------ | ---------------------------------------------------------------- |
| `/`                                  | Redirect to dashboard, sign-in or forbidden according to session |
| `/sign-in`                           | Legacy redirect to centralized Auth                              |
| `/forbidden`                         | Existing access-denied and sign-out screen                       |
| `/dashboard`                         | Operator overview                                                |
| `/management`                        | Redirect to Users tab                                            |
| `/management/users`                  | Administrative user inventory and search                         |
| `/management/users/$userId`          | User detail and management                                       |
| `/management/users/$userId/roles`    | Edit canonical role assignments                                  |
| `/management/users/$userId/status`   | Suspend or reactivate access                                     |
| `/management/users/$userId/sessions` | Review and revoke selected user sessions                         |
| `/management/roles`                  | Canonical role and permission inventory                          |
| `/management/roles/$roleId`          | Read-only role detail                                            |
| `/management/sessions`               | User session management (target user selection)                  |
| `/system`                            | Redirect to Audits tab                                           |
| `/system/audits`                     | Administrative audit events                                      |
| `/system/audits/$auditId`            | Read-only audit event detail                                     |
| `/system/health`                     | Infrastructure dependency health                                 |
| `/system/stats`                      | Compatibility redirect to Dashboard                              |

All former paths under `/users`, `/roles`, `/sessions`, `/audits`, `/health` redirect to their corresponding canonical Management or System destination after the existing session guard. Both `/stats` and `/system/stats` redirect to Dashboard. Deep links preserve identifiers, query parameters and fragments; the aliases never render independent content.

OAuth MCP client registration remains a local CLI workflow, so there is no unsupported MCP-client management route. Administrative user creation, generic user profile editing, role creation/editing and individual session detail are not represented because corresponding APIs are absent. The operator navigation links and URL-backed tabs point to these canonical routes, while domain authorization remains in the API.

The Console mounts its fixed-locale shared use-intl provider at application bootstrap. The root route is an Outlet only; each page owns a domain folder with a composition-only route layout and an index page, while the protected parent alone renders the application shell. Nested user details inherit the users outlet; public sign-in and forbidden layouts remain outside the protected shell. All new navigation and scaffold labels use the shared Console and Shell catalogs. No locale URL segment or language switcher is added. Central Auth receives the existing default locale en-IN; return URLs are validated against configured application origins and protected routes. Sign-out clears actor-scoped caches and goes to Auth without a stale return target.

Product users stay on [`@timestate/timestate-web`](web-app.md); this app is not linked from the public SPA.

## Typed API client

Same pattern as the web app: `timestateRpcCall` with `credentials: "include"`, validated **`VITE_API_ORIGIN`** via `@timestate/packages-config/timestate-console`.

## Local dev

```bash
cp src/apps/timestate-console/.env.example src/apps/timestate-console/.env   # optional
cp src/apps/timestate-api/.env.example src/apps/timestate-api/.env
pnpm --filter @timestate/timestate-api dev      # 4001
pnpm --filter @timestate/timestate-auth dev  # 4008 — central Auth
pnpm --filter @timestate/timestate-console dev  # 4007
```

Ensure API `.env` includes `TIMESTATE_CONSOLE_ORIGIN=http://localhost:4007`.

### Smoke

1. Assign `admin` on an explicitly disposable test user’s `user.role` in the development database; never change a real user’s role for QA.
2. **Sign in** through `http://localhost:4007/sign-in` → central Auth on port 4008; an administrator returns to the Console dashboard.
3. **Non-admin** session → `/forbidden` after sign-in.
4. **Sign out** → central Auth sign-in with no return target; protected deep links send the intended path to Auth.
5. Check all twelve operator pages, the two section redirects, and thirteen compatibility aliases. Confirm active tab state on nested detail routes, keyboard navigation, reload, back/forward, and direct anonymous/non-admin links.

## Related

- [Apps](apps.md) · [Auth](auth.md) · [Permissions](permissions.md)
