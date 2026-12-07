# @timestate/web

Client SPA (Vite, React 19, TanStack Router + Query, Tailwind v4, **use-intl**). Locale routes `/$locale` use `@timestate/feature-intl`. Calls `@timestate/timestate-api` via `timestateRpcCall` (`VITE_API_ORIGIN`, credentialed cookies). Auth UI on `/$locale/sign-in|sign-up|account`.

**Filter:** `@timestate/web`

Guide: [Web app](../../../docs/web-app.md)

## Dev

`pnpm --filter @timestate/web dev` (port **4000**). Run API on **4001** when you wire RPC.

## After changes

`pnpm --filter @timestate/web check-types` · `pnpm --filter @timestate/web build` · repo root `pnpm verify`
