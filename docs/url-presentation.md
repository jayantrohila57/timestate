# Dynamic URL presentation

The browser-safe URL configuration package owns canonical paths, roles, access, hierarchy and navigation projections. The reusable `@timestate/feature-url-registry` feature adds actor-scoped ephemeral Zustand presentation state to those immutable descriptors. It does not fetch data, persist state or change route permissions.

Mount `UrlPresentationProvider` with an actor key in a protected application layout. A changed actor key creates a fresh store. Use `useRoutePresentation` or `useRoutePresentationList` with route IDs and a placement; these select relevant routes only and preserve the underlying canonical descriptor.

Hosts supply label/title/description translation-key overrides, validated counts and badges using `useUrlPresentationActions`. A count is available only for its declared capability and allowed placement. A genuine zero is rendered; unknown counts remain absent. An undefined override restores the static default, while a null badge hides it explicitly. Counts and badges never affect authorization. Use `RouteIndicators` as a reusable leaf, supplying localized count and badge labels from the caller.
