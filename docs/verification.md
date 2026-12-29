# Verification

Use Node 26+ and the pnpm version in [package.json](../package.json).

| Command       | What it runs                                                        |
| ------------- | ------------------------------------------------------------------- |
| `pnpm dev`    | App dev servers only (`src/apps/*` via Turbo)                       |
| `pnpm check`  | Biome, TypeScript checks, and Vitest                                |
| `pnpm test`   | Workspace test scripts through Turbo                                |
| `pnpm build`  | Workspace build scripts through Turbo                               |
| `pnpm verify` | Frozen install, version and changelog check, check, test, and build |

Use `pnpm install` to set up dependencies and `pnpm verify` to run the full gate before finishing work. Use `pnpm check:fix` to apply Biome fixes. [pnpm-workspace.yaml](../pnpm-workspace.yaml) already permits install scripts for Lefthook and esbuild.

See [versioning](versioning.md) for the changelog, version bump, and tagging steps to follow when asked to commit.

## Git hooks

`pnpm install` runs the root `prepare` script. In a Git working tree it installs Lefthook; exported build sources without Git metadata skip hook installation rather than failing dependency installation. Run `pnpm prepare` to reinstall the hooks directly. [Lefthook](../lefthook.yml) runs `pnpm verify` on pre-commit and pre-push, and a failure blocks the operation. Use `git commit --no-verify` only if the user explicitly asks.

The gate runs locally. If GitHub CI is introduced, have its workflow run `pnpm verify`.

See [turbo.json](../turbo.json) for task dependencies and [scripts/repo-ci.sh](../scripts/repo-ci.sh) for the verification sequence.
