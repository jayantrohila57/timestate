# TypeScript

- Apps extend `@timestate/packages/typescript-config/app.json`. If an app uses `@/*`, map it to `./src/*` in its own `tsconfig.json` without `baseUrl`. Configure the same alias in the runtime and test tooling that need it.
- TypeScript libraries extend `@timestate/packages/typescript-config/library.json`. It enables composite builds and declaration output.
- In ESM libraries that emit JavaScript with `tsc`, use `.js` extensions for imports of TypeScript source files. **`@timestate/timestate-api`** uses `tsc` + `tsc-alias`. **`@timestate/timestate-web`** is a Vite SPA (`moduleResolution: Bundler`, `@/` in Vite + `tsconfig.json`, no emit).
- Biome handles formatting and import sorting. Biome groups type-only imports, Node built-ins, external packages, workspace packages (`@timestate/`), then local aliases and relative paths, with blank lines between groups. Preserve side-effect imports.
- Separate imports from executable code and distinct declarations/components with a blank line. Biome does not enforce arbitrary statement padding, so that is a source convention.
- Biome warns about nested ternaries, overly complex functions (cognitive score above 20), callbacks nested more than four levels, and simplifiable logic. Extract intermediate calculations, predicates, and query-building steps into named values/helpers. Warnings keep existing code buildable while making debt visible; do not mechanically rewrite SQL or change semantics.

See the [shared configs](../src/packages/typescript-config) and [Biome config](../biome.json) for the actual settings.

For format-on-save and schema settings, see [Editor](editor.md).
