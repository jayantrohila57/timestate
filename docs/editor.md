# Editor

Open the repo root in VS Code and install the recommended [Biome extension](../.vscode/extensions.json) (`biomejs.biome`). Run `pnpm install` from the repo root so the extension can use the workspace's Biome binary.

[Workspace settings](../.vscode/settings.json) enable formatting, import sorting, and Biome fixes on save. They point package, TypeScript, Biome, and Turbo JSON files to [vendored schemas](../.vscode/schemas/) for offline editor validation.

The [Biome config](../biome.json) excludes `.vscode` from repo checks. Markdown in `docs/` is formatted by Biome and checked by `pnpm verify`.
