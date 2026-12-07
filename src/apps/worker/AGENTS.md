# @timestate/worker

Background job host (pg-boss workers + `GET /health`).

**Filter:** `@timestate/worker`

Guide: [Worker](../../../docs/worker.md)

## Dev

`pnpm --filter @timestate/worker dev` (default port **4002**)

## After changes

`pnpm --filter @timestate/worker test` · repo root `pnpm verify`
