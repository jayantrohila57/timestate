# TypeScript

- Apps extend `@timestate/packages/typescript-config/app.json`. If an app uses `@/*`, map it to `./src/*` in its own `tsconfig.json` without `baseUrl`. Configure the same alias in the runtime and test tooling that need it.
- TypeScript libraries extend `@timestate/packages/typescript-config/library.json`. It enables composite builds and declaration output.
- In ESM packages that emit JavaScript with `tsc`, use `.js` extensions for imports of TypeScript source files. If the app uses `@/` with `tsc` output, run `tsc-alias` after compilation. See the [Web package scripts](../src/apps/web/package.json).
- Biome handles formatting and import sorting. Order imports as Node built-ins, external packages, `@/` and `@timestate/`, then relative imports.

See the [shared configs](../src/packages/typescript-config) and [Biome config](../biome.json) for the actual settings.

For format-on-save and schema settings, see [Editor](editor.md).
