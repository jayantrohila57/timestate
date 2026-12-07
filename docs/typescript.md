# TypeScript

- Apps extend `@timestate/packages/typescript-config/app.json`. If an app uses `@/*`, map it to `./src/*` in its own `tsconfig.json` without `baseUrl`. Configure the same alias in the runtime and test tooling that need it.
- TypeScript libraries extend `@timestate/packages/typescript-config/library.json`. It enables composite builds and declaration output.
- In ESM libraries that emit JavaScript with `tsc`, use `.js` extensions for imports of TypeScript source files. **`@timestate/timestate-api`** uses `tsc` + `tsc-alias`. **`@timestate/timestate-web`** is a Vite SPA (`moduleResolution: Bundler`, `@/` in Vite + `tsconfig.json`, no emit).
- Biome handles formatting and import sorting. Order imports as Node built-ins, external packages, `@/` and `@timestate/`, then relative imports.

See the [shared configs](../src/packages/typescript-config) and [Biome config](../biome.json) for the actual settings.

For format-on-save and schema settings, see [Editor](editor.md).
