# Environment

Use `loadEnv()` from `@timestate/config` in apps. It validates the process environment with Zod and accepts an explicit input object for tests. Shell variables supply values and the schema supplies defaults. The repo has no root `.env` loading.

The [schema](../src/infra/config/src/env.ts) defaults `NODE_ENV` to `development` and `LOG_LEVEL` to `info`. Both are listed in Turbo's [global environment inputs](../turbo.json).

Add variables to the schema and update its [tests](../src/infra/config/src/env.test.ts). Set defaults where appropriate and account for variables that affect Turbo task results in its cache inputs. Add a root `.env.example` only if requested. If file-based loading is introduced, put it in `@timestate/config`.
