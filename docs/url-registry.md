# Browser URL registry

The browser-safe `@timestate/packages-config/url-registry` subpath owns the canonical Web, Auth and Console route templates. Every descriptor has an app/key identifier, path, localized label/title/description keys (where applicable), icon token, access requirement, parent/group/order and navigation/search metadata. The registry is deeply frozen. `urlNavigation` and `urlNavigationGroups` project the same descriptors into sidebars/tabs; `routeHref` encodes locale/parameters and preserves search/hash. The exact origins and protected return-path policy remain in `auth-redirect`. Legacy aliases stay in compatibility resolvers; TanStack file-generated `createFileRoute` IDs must remain literal. API endpoints are separate.

`matchUrlRoute` and `routeBreadcrumbTrail` derive canonical active routes and ancestor links. Searchable route metadata is role-filtered; no command-search UI is installed.

Optional route counts and badges are independent presentation capabilities. Counts declare a source identifier, placement and localized label key. Missing is not zero; a host domain query may supply a nonnegative integer (including zero). Badges declare localized label, tone, variant and optional placements. No arbitrary real routes are marked New/Beta, and the registry performs no network requests.

The `@timestate/feature-url-registry` Zustand store overlays only route presentation keys, counts and badges, with a separate ephemeral instance per authenticated actor/role scope. It cannot modify canonical paths, access policy, parent or group. React selectors subscribe only to projected route IDs; query/server data remains in TanStack Query. The sidebar and tabs consume localized indicators when a host supplies values; no fake count or badge is displayed. Changing actor scope or unmounting the protected layout resets dynamic state.

Breadcrumb adapters can consume the same route trail and presentation projection once the reusable Breadcrumbs Kit is installed. User-specific route IDs are not hardcoded into labels or static metadata.
