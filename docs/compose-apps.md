# App containers (Compose)

Compose project **`timestate`**. **Runnable app images** (API gateway, worker, and similar) will live under `src/infra/compose/services/<app>/` when packages exist in `src/apps/`. Today the compose file includes **shared infra only** — see [Local services](local-services.md).

Build context for future app images is the **repo root** (see existing Docker patterns in git history or [Apps](apps.md)).

## Naming and ports

| Compose service      | Container name       | Image                      | Host → container port                                                       |
| -------------------- | -------------------- | -------------------------- | --------------------------------------------------------------------------- |
| `timestate-postgres` | `timestate-postgres` | `postgres:19-alpine`       | `4003` → `5432` (see [Local services](local-services.md))                   |
| `timestate-minio`    | `timestate-minio`    | `cgr.dev/chainguard/minio` | `4004` → S3 API, `4005` → console (see [Local services](local-services.md)) |
| `timestate-ollama`   | `timestate-ollama`   | `ollama/ollama`            | `4006` → `11434` (Compose profile `ollama`; see [Ollama](ollama.md))        |

Reserve **`4001`–`4002`** for the next **web** and **worker** (or equivalent) app services, and **`4007+`** for more infra in the same project.

Labels on each service: `com.timestate.service`, `com.timestate.port`, `com.timestate.autoheal` (for optional [autoheal](#optional-autoheal)).

## Health checks

Compose **`healthcheck`** marks a container **healthy** or **unhealthy** (visible in `docker compose ps`).

| Service              | Probe                | Notes                                                                      |
| -------------------- | -------------------- | -------------------------------------------------------------------------- |
| `timestate-postgres` | `pg_isready`         | [postgres/compose.yml](../src/infra/compose/services/postgres/compose.yml) |
| `timestate-minio`    | TCP `127.0.0.1:9000` | API port inside the container                                              |
| `timestate-ollama`   | `ollama list`        | Profile `ollama` only                                                      |

RPC dependency detail (`health.db.ok`, …) is for a future HTTP host — see [Health](health.md).

```bash
docker compose -f src/infra/compose/docker-compose.yml \
  --project-directory src/infra/compose ps
```

## Restart policies

Every service in `src/infra/compose/services/*/compose.yml` sets **`restart: unless-stopped`**:

| Service                 | Recover after crash?                                     | After `docker compose stop` / `down`?   |
| ----------------------- | -------------------------------------------------------- | --------------------------------------- |
| postgres, minio, ollama | Yes — Docker restarts the container if the process exits | No — stays stopped until you `up` again |

Use `docker compose … ps` and `docker inspect --format '{{.State.Restarting}}' <container>` when debugging restart loops.

## Self-healing

| Situation                | Detection             | Recovery (default)                                                      |
| ------------------------ | --------------------- | ----------------------------------------------------------------------- |
| Process crash / OOM exit | Container exits       | **`restart: unless-stopped`**                                           |
| Container missing        | `compose ps` absent   | **`docker compose up -d`**                                              |
| Unhealthy (failed probe) | `(unhealthy)` in `ps` | Optional [**autoheal**](#optional-autoheal) or `docker compose restart` |

**Reconcile the stack:**

```bash
docker compose -f src/infra/compose/docker-compose.yml \
  --project-directory src/infra/compose up -d
```

Data survives recovery — [Persistent storage](#persistent-storage).

### Optional autoheal

[`timestate-autoheal`](../src/infra/compose/services/autoheal/compose.yml) (profile **`autoheal`**) restarts containers labeled **`com.timestate.autoheal=true`** when they stay **unhealthy**. Requires `/var/run/docker.sock` on trusted dev hosts only.

## Run shared infra

From the repo root:

```bash
cp src/infra/compose/.env.example src/infra/compose/.env

docker compose -f src/infra/compose/docker-compose.yml \
  --project-directory src/infra/compose up -d
```

With Ollama:

```bash
docker compose -f src/infra/compose/docker-compose.yml \
  --project-directory src/infra/compose --profile ollama up -d
```

Check status:

```bash
docker compose -f src/infra/compose/docker-compose.yml --project-directory src/infra/compose ps
./src/infra/scripts/compose-verify-stack.sh
```

Stop everything:

```bash
docker compose -f src/infra/compose/docker-compose.yml --project-directory src/infra/compose down
```

(`down` without **`-v`** keeps named volumes.)

## Persistent storage

**Postgres**, **MinIO**, and **Ollama** mount **named volumes**:

| Named volume (Compose key) | Service  | Mount in container    | What persists                  |
| -------------------------- | -------- | --------------------- | ------------------------------ |
| `timestate-postgres-data`  | postgres | `/var/lib/postgresql` | Database files                 |
| `timestate-minio-data`     | minio    | `/data`               | Buckets and objects            |
| `timestate-ollama-data`    | ollama   | `/root/.ollama`       | Pulled models and Ollama state |

- **`docker compose down`** — volumes kept.
- **`docker compose down -v`** — destroys local DB/MinIO/Ollama data.

**Backups & DR** — [backup service](../src/infra/compose/services/backup/), [scripts](../src/infra/scripts/), [data/backups](../src/infra/data/) — see [Backups](backups.md).

## Layout

```text
src/infra/compose/
  docker-compose.yml    # name: timestate
  services/
    postgres/ → timestate-postgres :4003
    minio/    → timestate-minio :4004 (API), :4005 (console)
    ollama/   → timestate-ollama :4006 (profile ollama)
    backup/   → timestate-backup (profile backup)
    autoheal/ → profile autoheal
```
