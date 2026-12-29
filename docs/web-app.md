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

The pathless `_authenticated` route group owns the session guard and sole application shell. The Library section owns URL-backed library tabs. Web owns public sign-in/sign-up, Account (Personal and Security), Settings (Appearance and Language & Region), and Legal & Privacy (Privacy & Data and Help & Support). The retired Auth app paths are not redirected. Statistics remains an API capability for listing KPIs, not a standalone Web screen. Existing URLs remain available as redirects, preserving deep identifiers, query parameters and hashes. All rendered pages retain explicit route/index layout pairs.

| Canonical route                        | Access    | Purpose                                                                                                |
| -------------------------------------- | --------- | ------------------------------------------------------------------------------------------------------ |
| `/`, `/$locale/`                       | Redirect  | Locale Overview entry                                                                                  |
| `/$locale/overview`                    | Session   | Blank app Overview section                                                                             |
| `/$locale/settings`                    | Session   | Blank app Settings section (separate from the library)                                                 |
| `/$locale/sign-in`, `/$locale/sign-up` | Public    | Web sign-in/sign-up with validated return path                                                         |
| `/$locale/library`                     | Session   | Library parent; blank Library tab                                                                      |
| `/$locale/library/storage`             | Session   | Blank Storage tab scaffold                                                                             |
| `/$locale/library/history`             | Session   | History tab (upload history)                                                                           |
| `/$locale/library?perspective=bin`     | Session   | Explorer Bin scaffold (no trash listing or restore workflow yet); legacy `/library/bin` redirects here |
| `/$locale/account`                     | Protected | Account overview                                                                                       |
| `/$locale/account/activity`            | Protected | Account activity                                                                                       |
| `/$locale/account/notifications`       | Protected | Account notifications                                                                                  |
| `/$locale/stats`                       | Redirect  | Workspace; statistics remain available through APIs                                                    |

The nested Library history route is `/library/history/$uploadId`. The parent `/library` is the blank Library tab, reserved for file browsing. There is no Files page or tab. Previously published `/file-management` paths and retired `/library/files`, flat `/files`, and workspace file paths redirect to Library, preserving query parameters and hash. Valid legacy file identifiers and detail actions are retained in the `fileId` and `fileAction` query parameters; upload-create aliases trigger the existing lazy scaffold. Legacy Storage, history and activity paths redirect to their canonical tabs; Bin redirects into the Explorer perspective. Folder routes redirect to Library, setting a valid `folderId` query when present. Retired Settings/category/tag paths converge on Library. Unsupported deeper paths remain not-found; personal aliases redirect to Auth.

All authenticated route page bodies are intentionally empty until UI work is requested. The underlying existing file workspace presentation, API queries and mutations are preserved for later reattachment. HTTP APIs still enforce ownership and permissions. The shared shell owns the sign-out action and auth cache clearing. API requests remain in route orchestration, not presentation components.

Protected deep links use an absolute return URL validated against the configured app origins and protected paths. Tab selection is derived from the current URL, including reload, history navigation and nested routes; there is no separate local selected-tab state.

## Local dev

```bash
cp src/apps/timestate-web/.env.example src/apps/timestate-web/.env   # optional
cp src/apps/timestate-api/.env.example src/apps/timestate-api/.env
pnpm --filter @timestate/timestate-api dev   # 4001 — Postgres auth migrations required
pnpm --filter @timestate/timestate-web dev             # 4000
```

Open `http://localhost:4000`. Ensure API `.env` includes `TIMESTATE_WEB_ORIGIN=http://localhost:4000` (default).

### Browser verification (auth redirect)

1. Visit `/en-IN/library` while signed out; it opens Web sign-in with the absolute, validated return URL.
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

Library has a localized ghost Upload icon in the section header actions slot for write-capable users. It opens a single lazy right-side inset COSS Sheet scaffold with title and description, using the layout-scoped Zustand sheet manager and preserving current folder context. Uploaded-file forms, pickers, taxonomy assignment and batch workflow UI are deferred; existing server APIs and typed hooks stay intact. Legacy file-create paths redirect to Library and open the Sheet once using a temporary compatibility flag. No persistent file data in Zustand; folder creation uses the existing Form Kit and Text field, independently of the upload scaffold.

The former Uploads tab routes redirect to History, including old upload detail URLs. Primary tabs have compact accessible icons and localized labels; the upload action is a separate ghost icon in the section header.

Web navigation: Overview (default), expandable Library group (History, Activity, Storage), and distinct app-level Settings in the sidebar footer. Library index renders the explorer. Other page outlets remain blank.

### Library explorer

The canonical Library index owns a full-available-width/height COSS Card with a compact 44px header, owner-scoped folder tree and interactive file canvas. The header uses official COSS Button Group for folder history, independent 24px bounded address field with linked crumbs and click-to-edit, inline Search, outline New Folder and Sort, and official outline ToggleGroup for Icons/List/Columns. Mode and applied search state are validated URL parameters; three actual generic Explorer Kit views render the owner-scoped child folder/file records. Single click or Enter on folders navigates canonically; file clicks open read-only verified details, not content preview. The address shows a clean human-readable path and accepts exact owner-scoped name paths or safe canonical current-locale Library URLs (relative or same-origin) with an optional validated UUID. It verifies folder ownership and rejects ambiguous or invalid paths before navigating. The permanent compact COSS Input Group has an inline Search icon and clear action; Enter applies the validated URL query. Standalone Refresh refetches active owner-scoped folder/file queries, counts and tree records without resetting the view, folder or sort; COSS toast indicates success or failure.

The route owns typed React Query calls for root and lazily expanded folder branches, paging, and validated ancestors. A module-owned scoped Zustand store owns ephemeral explorer presentation state, including tree expansion, paging, editor/dialog state and sort preferences; URL and query cache remain authoritative for location and server records. The generic presentation lives in Explorer Kit and receives data and callbacks. The file domain owns its creation/detail dialogs. COSS Buttons, Collapsible and ScrollArea render a semantic keyboard-operable ARIA tree (neither official COSS nor Shadcn currently has a Tree primitive). Six immutable system domain folders are provisioned server-side; ordinary creation is available only within a verified system tree, using the existing COSS Dialog/Form Kit/typed mutation. Legacy roots remain readable. The viewer renders only actual owner-scoped folder/file records and direct-child counts. No fake file data or public CDN publication. The viewport is constrained to the available shell; COSS ScrollArea independently scrolls and fades overflow edges. Mobile stacks the folder and main canvas. The tree uses normal background and the main uses the subtle sidebar theme token.

[Explorer Kit](explorer-kit.md) provides the Library explorer’s reusable UI and interaction state. The Library explorer uses an actor-scoped, ephemeral Zustand provider from `@timestate/feature-explorer-kit` for tree expansion/collapse, pagination page counts, focused tree item, New Folder dialog, address-edit lifecycle, inline search draft and sort preference and native navigation revision. The route owns validated folder/view/applied search and React Query owns server records. Changing owners resets the store; changing folders cancels pending address verification and discards local address/dialog state. There is no storage persistence or duplicate server/URL state.

A file click opens a domain-owned, read-only details dialog via the validated `fileId` URL parameter. The route queries the owner-scoped file Get procedure; only a verified response can disclose the file name, MIME type, actual byte size and modification date. Invalid or inaccessible file IDs show neutral unavailable state, and closing removes file-specific query parameters while retaining the folder, view and search. File content, download, editing and preview are not opened by this scaffold.

The Web authenticated shell owns the Upload action and one lazy inset sheet host. The top sidebar action is available to permitted writers throughout Web, including Overview and Library. Legacy `upload=1` aliases still open the sheet and are consumed without adding history. The upload form remains deferred.

Finance navigation begins with a protected Banking route scaffold; no financial records or processing are implemented by this route.

Finance expands into six protected, URL-registry-owned domain parents and their 23 category routes. Parents are independent landing pages with a single shared domain heading and URL-backed category tabs, all with blank bodies, no business APIs or data changes. Main application navigation group headings are independently collapsible; page links never serve as disclosure controls. Finance domain rows are disclosure-only controls. The active category’s domain is pinned open and one other domain may be manually previewed; selecting a category pins its domain and closes the other. Direct domain landing URLs remain available as compatibility section layouts with category tabs. Resources contains ordinary Library, History, Activity and Storage links. All paths are locale-aware and use localized registry labels and descriptions.

The Resources section heading is shared by Library, History, Activity, and Storage. The active URL still controls the tab and global breadcrumb; the internal Explorer remains Library.

The protected application shell constrains its height to the viewport. The main navigation scrolls independently in the shared COSS ScrollArea with overflow fades; the brand, Web Upload action and collapse footer remain fixed in the sidebar, and the main route content has its own scroll region.

All scaffolded Web destination bodies render a shared localized COSS Empty state with a small original line illustration and honest setup copy. Library explorer remains functional and is not replaced. The placeholder reads no records and does not imply any stored records are absent.

The Web Masters navigation group has one Institutions page (`/$locale/masters/institutions`), with its own section heading and illustrated setup state. The group landing URL redirects to Institutions. Institution Types will be a future filter; branch information belongs inside a bank-account detail. No institution records, third-party data, business schema, filters or forms are added.

Import History is the existing `/$locale/library/history` navigation page; it remains an illustrated setup scaffold, not a live history table. The authenticated Web shell now owns one actor-scoped Uploader Kit provider. Its reusable layout is lazily mounted on first upload intent, using the same Zustand visibility state (closed/open/minimized). The actual local host supplies honest idle status only; no picker, transfer, progress, jobs or processing are activated. Minimize/outside/Escape transitions to the bottom-right card and restoring reopens the same layout. Idle X closes; future active X minimizes. Shared COSS Button/Sheet stay unchanged.

Uploader summary acknowledgement is scoped to the authenticated account in the current browser: Done resets the local conversation and suppresses automatic reopening of a password-deferred summary after reload. Pending transfer and processing work still recovers, and Import History remains the authoritative place to reopen acknowledged imports. Only opaque batch identifiers are persisted locally; files, passwords and document content are not persisted by this preference.

The locale root renders a minimal public Get Started landing for anonymous visitors and redirects signed-in users to Overview.

### Account, Settings and Legal & Privacy

Settings is a single authenticated shell modal, not a URL family. Account, Security (including Privacy & Data), Preferences and AI & Usage use typed modal destinations. AI & Usage contains AI Settings, Usage and Storage; AI enablement and provider selection are not part of appearance preferences. Legal & Support is a separate authenticated shell modal, with no standalone route. No old Auth or retired Settings URLs redirect.
