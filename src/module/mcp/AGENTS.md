# @timestate/module-mcp

Umbrella for **MCP-facing business modules**. Each submodule is its own pnpm workspace under `src/module/mcp/<submodule>/`.

## Submodule layout

| Piece              | Location                                                                                                                                                |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Workspace package  | `mcp/<submodule>/package.json` → `@timestate/module-mcp-<submodule>`                                                                                    |
| Umbrella re-export | `@timestate/module` → `@timestate/module/mcp/<submodule>` (see [`package.json`](./package.json))                                                        |
| Domain files       | `mcp-fixture.actions.ts`, `mcp-fixture.constants.ts`, `mcp-fixture.policy.ts`, `mcp-fixture.router.ts`, `mcp-fixture.utils.ts` at submodule `src/` root |
| Procedures         | `<area>/<procedure>/` with `*.schema.ts`, `*.service.ts`, `*.route.ts` (and middleware when needed) — same idea as [module/health](../health/)          |

Add a submodule:

1. `pnpm new:package` under `src/module/mcp/<name>` (or copy `fixture/`).
2. Register `workspace:*` on `@timestate/module-mcp` and export `./<name>` from `@timestate/module` (`src/module/package.json`).
3. Document the submodule in this table and add `mcp/<name>/AGENTS.md`.

| Submodule  | Role                                       |
| ---------- | ------------------------------------------ |
| `fixture/` | Phase 8 smoke tools (`whoami`, admin read) |

**Import:** `@timestate/module/mcp/<submodule>` · nested workspaces use `@timestate/module-mcp-<submodule>`.

Shared MCP HTTP wiring stays in [`@timestate/packages/mcp`](../../packages/mcp/).

## After changes

`pnpm --filter @timestate/module-mcp-fixture test` · repo root `pnpm verify`
