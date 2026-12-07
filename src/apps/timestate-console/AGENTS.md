# @timestate/timestate-console

Operator **admin SPA** — sign-in, role-gated dashboard shell, future management UI.

**Filter:** `@timestate/timestate-console`

Guide: [Console app](../../../docs/console-app.md)

## Dev

`pnpm --filter @timestate/timestate-console dev` (port **4007**). Run API on **4001** with `TIMESTATE_CONSOLE_ORIGIN=http://localhost:4007`.

## After changes

`pnpm --filter @timestate/timestate-console check-types` · `pnpm --filter @timestate/timestate-console build` · repo root `pnpm verify`
