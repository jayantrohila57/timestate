# Automated backups (Compose)

| Concern              | Path                                                                   |
| -------------------- | ---------------------------------------------------------------------- |
| Compose service      | **`src/infra/compose/services/backup/`**                               |
| Host operators       | **`src/infra/scripts/`**                                               |
| Archives & cron logs | **`src/infra/data/backups/`**, **`src/infra/data/logs/`** (gitignored) |

See [infra/scripts/AGENTS.md](../src/infra/scripts/AGENTS.md) and [infra/data/AGENTS.md](../src/infra/data/AGENTS.md).

Local **Postgres** and **MinIO** data from [named volumes](compose-apps.md#persistent-storage) can be backed up on a schedule or on demand. **Ollama** models are not included (large; re-`ollama pull` after restore or archive the `timestate-ollama-data` volume separately).

## What is backed up

| Source                   | Archive path (per run)      | Tool                            |
| ------------------------ | --------------------------- | ------------------------------- |
| `timestate-postgres`     | `<timestamp>/postgres.dump` | `pg_dump` custom format (`-Fc`) |
| `timestate-minio` bucket | `<timestamp>/minio/`        | `mc mirror` from `S3_BUCKET`    |

Each run creates `YYYY-MM-DDTHHMMSSZ/` under `src/infra/data/backups/` and updates `latest.txt`. Do not use `src/infra/backups/` (removed); if you still have archives elsewhere, move them into `src/infra/data/backups/` (Docker may create root-owned files — use `docker run … rm` or `sudo` if needed).

## One-shot (manual or host cron)

From the repo root:

```bash
mkdir -p src/infra/data/logs
chmod +x src/infra/scripts/compose-backup.sh   # once
./src/infra/scripts/compose-backup.sh
```

Requires **Postgres** and **MinIO** running (`docker compose … up -d timestate-postgres timestate-minio` or full stack).

Example **host cron** (daily at 03:00):

```cron
0 3 * * * cd /path/to/timestate && mkdir -p src/infra/data/logs && ./src/infra/scripts/compose-backup.sh >>src/infra/data/logs/backup.log 2>&1
```

## Scheduled (Compose profile `backup`)

[`timestate-backup`](../src/infra/compose/services/backup/compose.yml) loops forever: backup → prune → sleep.

```bash
docker compose -f src/infra/compose/docker-compose.yml \
  --project-directory src/infra/compose \
  --profile backup up -d timestate-backup
```

Interpolation from [`.env`](../src/infra/compose/.env.example) (copy from `.env.example`):

| Variable                  | Default     | Meaning                               |
| ------------------------- | ----------- | ------------------------------------- |
| `BACKUP_INTERVAL_SECONDS` | `86400`     | Seconds between runs (24h)            |
| `BACKUP_RETENTION_DAYS`   | `7`         | Delete backup folders older than this |
| `S3_BUCKET`               | `timestate` | MinIO bucket to mirror                |

Postgres credentials reuse `POSTGRES_*` / `MINIO_*` from the same `.env`.

## Verify backups (no live data changes)

```bash
./src/infra/scripts/compose-verify-backup.sh              # latest (from latest.txt)
./src/infra/scripts/compose-verify-backup.sh 2026-12-05T164416Z
```

Cron example (weekly):

```cron
0 4 * * 0 cd /path/to/timestate && mkdir -p src/infra/data/logs && ./src/infra/scripts/compose-verify-backup.sh >>src/infra/data/logs/backup-verify.log 2>&1
```

## Disaster recovery — restore

**Destructive:** overwrites the current Postgres database and MinIO bucket from the backup. Stop app containers first (the restore script does this for web/worker).

```bash
./src/infra/scripts/compose-restore.sh --yes                  # latest backup
./src/infra/scripts/compose-restore.sh --yes 2026-12-05T164416Z
```

Without `--yes`, the script prompts after warning you to stop writers.

### Recommended workflow

1. **Identify backup** — `cat src/infra/data/backups/latest.txt` or pick a timestamp folder.
2. **Verify archive** — `./src/infra/scripts/compose-verify-backup.sh <id>`.
3. **Restore** — `./src/infra/scripts/compose-restore.sh --yes <id>` (brings Postgres/MinIO up, restores, restarts web/worker).
4. **Verify stack** — `./src/infra/scripts/compose-verify-stack.sh` (`GET /health` on web and worker).
5. **Verify RPC deps** — call `health.db.ok`, `health.storage.ok`, … on `/api/rpc` ([Health](health.md)) or use your usual E2E checks.
6. **Ollama** (if used) — `docker compose --profile ollama up -d timestate-ollama` and re-pull models if needed.

### Manual restore (host tools)

**Postgres** — writers stopped, then:

```bash
pg_restore -h localhost -p 4003 -U timestate -d timestate --clean --if-exists \
  src/infra/data/backups/<timestamp>/postgres.dump
```

**MinIO** — with [mc](https://min.io/docs/minio/linux/reference/minio-mc.html):

```bash
mc alias set local http://localhost:4004 timestate localdev
mc mirror --overwrite src/infra/data/backups/<timestamp>/minio/ local/timestate
```

Practice on a copy of volumes or a separate machine before relying on this in production.

## Related

- [Persistent storage](compose-apps.md#persistent-storage)
- [Self-healing](compose-apps.md#self-healing)
