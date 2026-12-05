# Libraries

Choose `module` for domain logic, `feature` for a feature package, or `infra` for an infrastructure library. From the repo root, run `pnpm new:package <module|feature|infra> <kebab-name>`.

The [scaffolder](../scripts/new-package.sh) creates a private ESM package with a public entry point in `src/index.ts`, a shared library TypeScript config, and build, typecheck, and Vitest scripts. Consumers import the workspace package name. Its export resolves to `dist/index.js` after build.

The package name keeps its hyphens. For example, `billing-core` creates `@timestate/billing-core` with a sample export named `billingCore`.

Replace the scaffold's sample export and test with the library's implementation. Follow the [workspace dependency instructions](workspace.md) and run [verification](verification.md). For shared tooling under `src/packages/*`, use the [workspace conventions](workspace.md) and the package's own tooling requirements.
