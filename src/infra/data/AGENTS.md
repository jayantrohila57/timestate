# Infra data (`src/infra/data`)

Local-only host paths for backup archives and operator logs. Not imported by apps; contents are gitignored except this file.

| Path       | Purpose                                                                      |
| ---------- | ---------------------------------------------------------------------------- |
| `backups/` | Postgres + MinIO archives from [backup service](../compose/services/backup/) |
| `logs/`    | Optional cron output from [scripts](../scripts/) (e.g. `logs/backup.log`)    |

Docker may create root-owned files under `backups/`. Guide: [docs/backups.md](../../../docs/backups.md).
