# Repo scripts (`scripts/`)

Monorepo operators (not under `src/infra/scripts/`). Prefer **`repo-`** prefix.

| Script                   | Purpose                                     |
| ------------------------ | ------------------------------------------- |
| `repo-ci.sh`             | Full verification sequence (`pnpm verify`)  |
| `repo-check-version.mjs` | Root version vs `CHANGELOG.md`              |
| `repo-new-package.sh`    | Scaffold `module` / `feature` / `infra` pkg |

Infra Compose backup/DR: [src/infra/scripts/](../src/infra/scripts/).
