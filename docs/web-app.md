# Web app (`@timestate/timestate-web`)

Browser **SPA** under `src/apps/timestate-web`: React 19, Vite, TanStack Router (file routes), TanStack Query, Tailwind CSS v4. **No SSR** — API stays on [`@timestate/timestate-api`](timestate-api.md).

## Architecture

```text
Browser → @timestate/timestate-web (port 4000)
              fetch(credentials) → @timestate/timestate-api (port 4001) /api/rpc
```

The SPA calls the API on a **separate origin** in local dev. `TIMESTATE_WEB_ORIGIN` on the API enables CORS and Better Auth `trustedOrigins` for credentialed cookies — see [Auth](auth.md#browser-spa-cross-origin).

## Typed API client

| Piece              | Location                                                                                                 |
| ------------------ | -------------------------------------------------------------------------------------------------------- |
| `timestateRpcCall` | `src/lib/timestate-client.ts` — oRPC input shell, `credentials: "include"`, unwraps `{ json: envelope }` |
| Locale headers     | `apiRequestHeaders` in `src/lib/request-intl.ts` → `buildTimestateRequestHeaders`                        |
| Envelope → UI copy | `envelopeFeedbackMessage` / `parseEnvelopeResponse` in `src/lib/envelope-feedback.ts`                    |
| Auth procedures    | `src/lib/auth-api.ts` — `signUp`, `signIn`, `signOut`, `fetchAuthSession`                                |
| Session query      | `authSessionQueryOptions` in `src/lib/auth-query.ts`                                                     |

Client env: `parseWebClientEnv` / **`VITE_API_ORIGIN`** (default `http://localhost:4001`).

## Routes and access

The pathless `_authenticated` route group owns the session guard and sole application shell. The Library section owns URL-backed library tabs. Authentication and Personal account routes live in the dedicated Auth SPA on port 4008; Web redirects legacy paths there. Statistics remains an API capability for listing KPIs, not a standalone Web screen. Existing URLs remain available as redirects, preserving deep identifiers, query parameters and hashes. All rendered pages retain explicit route/index layout pairs.

| Canonical route                        | Access   | Purpose                                                 |
| -------------------------------------- | -------- | ------------------------------------------------------- |
| `/`, `/$locale/`                       | Redirect | Locale Overview entry                                   |
| `/$locale/overview`                    | Session  | Blank app Overview section                              |
| `/$locale/settings`                    | Session  | Blank app Settings section (separate from the library)  |
| `/$locale/sign-in`, `/$locale/sign-up` | Redirect | Auth SPA with validated return path                     |
| `/$locale/library`                     | Session  | Library parent; blank Library tab                       |
| `/$locale/library/storage`             | Session  | Blank Storage tab scaffold                              |
| `/$locale/library/history`             | Session  | History tab (upload history)                            |
| `/$locale/library/activity`            | Session  | Blank Library activity scaffold                         |
| `/$locale/library/bin`                 | Session  | Bin scaffold (no trash listing or restore workflow yet) |
| `/$locale/account`                     | Redirect | Auth SPA Account tab                                    |
| `/$locale/account/activity`            | Redirect | Auth SPA Personal activity tab                          |
| `/$locale/account/notifications`       | Redirect | Auth SPA Personal notifications tab                     |
| `/$locale/stats`                       | Redirect | Workspace; statistics remain available through APIs     |

The nested Library history route is `/library/history/$uploadId`. The parent `/library` is the blank Library tab, reserved for file browsing. There is no Files page or tab. Previously published `/file-management` paths and retired `/library/files`, flat `/files`, and workspace file paths redirect to Library, preserving query parameters and hash. Valid legacy file identifiers and detail actions are retained in the `fileId` and `fileAction` query parameters; upload-create aliases trigger the existing lazy scaffold. Legacy Storage, history, activity and Bin paths redirect to their canonical tabs. Folder routes redirect to Library, setting a valid `folderId` query when present. Retired Settings/category/tag paths converge on Library. Unsupported deeper paths remain not-found; personal aliases redirect to Auth.

All authenticated route page bodies are intentionally empty until UI work is requested. The underlying existing file workspace presentation, API queries and mutations are preserved for later reattachment. HTTP APIs still enforce ownership and permissions. The shared shell owns the sign-out action and auth cache clearing. API requests remain in route orchestration, not presentation components.

Protected deep links use an absolute return URL validated against the configured app origins and protected paths. Tab selection is derived from the current URL, including reload, history navigation and nested routes; there is no separate local selected-tab state.

## Local dev

```bash
cp src/apps/timestate-web/.env.example src/apps/timestate-web/.env   # optional
cp src/apps/timestate-api/.env.example src/apps/timestate-api/.env
pnpm --filter @timestate/timestate-api dev   # 4001 — Postgres auth migrations required
pnpm --filter @timestate/timestate-auth dev  # 4008 — central Auth
pnpm --filter @timestate/timestate-web dev             # 4000
```

Open `http://localhost:4000`. Ensure API `.env` includes `TIMESTATE_WEB_ORIGIN=http://localhost:4000` (default).

### Browser verification (auth redirect)

1. Visit `/en-IN/library` while signed out; it opens the Auth SPA with the absolute, validated return URL.
2. Sign in through Auth and return to the workspace. The API’s HTTP-only session cookie authenticates both browser apps.
3. Open the header Account link; it opens Auth’s protected account section.
4. Sign out from either app; the API revokes the session and protected access redirects to Auth again.
5. Legacy Web sign-in/sign-up and account/activity/notification URLs redirect safely to Auth.

## Infrastructure workspace

`/$locale/library` is a session-guarded routing scaffold. Domain APIs use the shared oRPC client; existing workspace UI is preserved but not mounted.

## Browser verification (infrastructure)

Sign in, open `/en-IN/library`, click each tab, verify the blank body and the lazy inset Upload scaffold. The upload workflow and explorer are intentionally not rendered yet.

## Scripts

| Script        | Role                         |
| ------------- | ---------------------------- |
| `dev`         | Vite dev server on **4000**  |
| `build`       | Production bundle to `dist/` |
| `preview`     | Serve `dist/` on **4000**    |
| `check-types` | `tsc --noEmit`               |
| `test`        | Vitest (jsdom)               |

## Routing

File routes live in `src/routes/`. `vite.config.ts` uses `@tanstack/router-plugin` to emit `src/routeTree.gen.ts` on dev/build — commit the generated file after route changes.

Path alias: `@/*` → `src/*` (Vite + `tsconfig.json`).

Locale paths: `/` redirects to `/en-IN` (default); supported tags in `@timestate/feature-intl`. Layout route `/$locale` mounts **use-intl** `IntlProvider` — see [Internationalization](i18n.md). API calls send `apiRequestHeaders` from the active locale.

Router context carries `queryClient` for protected-route `beforeLoad` session checks (`src/router-context.ts`).

## Docker Compose (profile `web`)

Service **`timestate-web`** in [`src/infra/compose/services/timestate-web`](../src/infra/compose/services/timestate-web/) — nginx serving the Vite `dist/` bundle. Host **`:4000`**. Set **`VITE_API_ORIGIN`** at **image build** time (default `http://localhost:4001` for browser calls to the API on the host).

```bash
docker compose -f src/infra/compose/docker-compose.yml \
  --project-directory src/infra/compose --profile web up -d --build timestate-web
```

Smoke: `src/infra/scripts/compose-verify-timestate-web.sh`

## Related

- [Apps](apps.md) · [Environment](environment.md) · [App containers](compose-apps.md) · [Internationalization](i18n.md) · [Auth](auth.md) · [Errors](errors.md)

Library has a localized ghost Upload icon in the section header actions slot for write-capable users. It opens a single lazy right-side inset COSS Sheet scaffold with title and description, using the layout-scoped Zustand sheet manager and preserving current folder context. Uploaded-file forms, pickers, taxonomy assignment and batch workflow UI are deferred; existing server APIs and typed hooks stay intact. Legacy file-create paths redirect to Files and open the Sheet once using a temporary compatibility flag. No persistent file data in Zustand and no forms or field plugins are implemented in Library.

The former Uploads tab routes redirect to History, including old upload detail URLs. Primary tabs have compact accessible icons and localized labels; the upload action is a separate ghost icon in the section header.

Web navigation: Overview (default), expandable Library group (Files, History, Bin, Settings), Storage, and distinct app-level Settings in the sidebar footer. These routes use shared localized section headers and blank page outlets only. No content features are implemented in this routing phase.
