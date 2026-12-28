# Auth app (`@timestate/timestate-auth`)

A locale-aware React 19/Vite/TanStack Router client-side application (port **4008**); no SSR, Next.js, server functions or separate auth database. It alone renders sign-in, registration and the personal account shell (Account, Security, Activity, Notifications, Appearance URL-backed tabs). Web owns workspace resource routes, Console owns admin routes. Existing Web and Console account/auth URLs are compatibility redirects to the Auth origin rather than duplicate forms.

The central API (4001) already owns Better Auth and its HTTP-only cookie. All three local apps use the same `localhost` cookie host and validated CORS/Better Auth trusted origins. Browser return targets are absolute URLs validated against exact configured Web, Auth, Console origins and protected route families; reject external hosts, credentials, non-web protocols, unsafe paths and sign-in loops. Auth registration/sign-in validates `returnTo` before navigation; defaults to its local account route. Web/Console guards send the original intended destination. A non-admin attempting Console still reaches its forbidden page. Sign-out clears the central session and app query cache; other apps revalidate on protected-route entry/focus, never use tab visibility as authorization.

Local origins: `http://localhost:4008` Auth, `http://localhost:4000` Web, `http://localhost:4007` Console, `http://localhost:4001` API. Configure browser `VITE_AUTH_ORIGIN`, `VITE_WEB_ORIGIN`, `VITE_CONSOLE_ORIGIN`, and `VITE_API_ORIGIN` consistently and API `TIMESTATE_AUTH_ORIGIN` alongside the existing trusted origins. Use `localhost` consistently (do not mix hostnames). Preserves the separately secured MCP OAuth authorization/consent routes on the API; no protocol refactor.

Verification: sign in once through Auth then open both other apps, verify nonadmin forbidden, exact deep link after sign-in, hostile return target rejected, sign-out revokes shared cookie, and protected routes revalidate. Protected Account, Activity and Notifications route bodies use owner-scoped API queries and reusable domain components. Public sign-in and registration use the module-owned Auth presentation, a shared public header, centered Form Kit layouts and the exact Text/Password Field Kit plugins. Existing auth guards, mutations, session and return destinations are unchanged.

## Canonical routes

- `/` redirects to the default locale landing.
- `/$locale/`, `/$locale/sign-in`, `/$locale/sign-up` are outside the account shell.
- `/$locale/account` owns the single personal section with URL tabs Account, Security, Activity (`/account/activity`), Notifications (`/account/notifications`), and Appearance; `/account/activity/$activityId` shows the selected activity record.
- Old direct activity/notifications paths resolve through a compact locale catchall without rendering duplicate pages. Invalid paths remain not found.

Run `pnpm --filter @timestate/timestate-auth dev` from the monorepo. Sign in via the Auth application once; other SPAs guard their own routes and do not render login forms.

Without an explicitly trusted return target, both sign-in and registration land on localized Web Overview. Existing allowlisted Web, Auth or Console protected return paths remain valid; hostile targets fall back to Web Overview.

## Personal account implementation

The personal account uses authenticated self-profile and own-session APIs backed by Better Auth, never the administrator's user/session APIs. Profile exposes display name, email, verification state and creation date, with a validated display-name update. Sessions expose only metadata and IDs (never session tokens); only non-current sessions can be revoked from Security. Appearance uses the installed Shell theme preference and actual locale routes; no placeholder preferences. Activity and Notifications reuse their owner-filtered module APIs. Route pages orchestrate queries and mutations; domain components render data and forms. Sensitive settings and account integrations without configured backend services stay unavailable rather than becoming placeholder controls.
