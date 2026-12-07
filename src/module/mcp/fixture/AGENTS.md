# @timestate/module-mcp-fixture

MCP smoke-test procedures and action catalog for Vitest hosts (`fixture_whoami`, `fixture_admin_read`, internal ping omitted from MCP discovery). Not mounted on production `appRouter`.

**Import:** `@timestate/module/mcp/fixture` · **Filter:** `@timestate/module-mcp-fixture`

Layout mirrors [module/health](../../health/): subdomain folders (`session/whoami`, `admin/read`, …) with `*.schema.ts`, `*.service.ts`, and `*.route.ts` per procedure; root `mcp-fixture.actions.ts`, `mcp-fixture.constants.ts`, `mcp-fixture.policy.ts`, `mcp-fixture.router.ts`, and `mcp-fixture.utils.ts`.

## After changes

`pnpm --filter @timestate/module-mcp-fixture check-types` · repo root `pnpm verify`
