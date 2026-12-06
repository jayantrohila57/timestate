# App containers (Compose)

Compose project **`timestate`**. Each app has a folder under **`src/infra/compose/services/<app>/`** (`compose.yml`, `Dockerfile`, `.env`). The root [docker-compose.yml](../src/infra/compose/docker-compose.yml) `include`s those files. Build context is the **repo root**.

## Naming and ports

| Compose service      | Container name       | Image                      | Host → container port                                                       |
| -------------------- | -------------------- | -------------------------- | --------------------------------------------------------------------------- |
| `timestate-web`      | `timestate-web`      | `timestate-web:local`      | `4001` → `4001`                                                             |
| `timestate-worker`   | `timestate-worker`   | `timestate-worker:local`   | `4002` → `4002`                                                             |
| `timestate-postgres` | `timestate-postgres` | `postgres:19-alpine`       | `4003` → `5432` (see [Local services](local-services.md))                   |
| `timestate-minio`    | `timestate-minio`    | `cgr.dev/chainguard/minio` | `4004` → S3 API, `4005` → console (see [Local services](local-services.md)) |
| `timestate-ollama`   | `timestate-ollama`   | `ollama/ollama`            | `4006` → `11434` (Compose profile `ollama`; see [Ollama](ollama.md))        |

Reserve **`4007+`** for more infra in the same project. `PORT` is in each app’s Zod schema and in `services/<app>/.env.example`.

Web and Worker images use **Node 26** (`node:26-bookworm-slim`, digest-pinned in each `Dockerfile`) and **pnpm 12** at build time.

Web runs **Next.js** on `PORT` (`GET /api/health` → `ok`, UI on `/`, API on `/api/*`). Worker runs a small Node HTTP server on `PORT` (`GET /health`, `GET /`). Web waits for healthy Postgres and MinIO (`depends_on`); Worker waits for healthy Postgres and MinIO.

Labels on each service: `com.timestate.service`, `com.timestate.port`, `com.timestate.autoheal` (for optional [autoheal](#optional-autoheal)).

## Health checks

Compose **`healthcheck`** marks a container **healthy** or **unhealthy** (visible in `docker compose ps`). **`depends_on: condition: service_healthy`** blocks apps until infra is ready.

| Service              | Probe                                                   | Notes                                                                      |
| -------------------- | ------------------------------------------------------- | -------------------------------------------------------------------------- |
| `timestate-postgres` | `pg_isready`                                            | [postgres/compose.yml](../src/infra/compose/services/postgres/compose.yml) |
| `timestate-minio`    | TCP `127.0.0.1:9000`                                    | API port inside the container                                              |
| `timestate-ollama`   | `ollama list`                                           | Profile `ollama` only                                                      |
| `timestate-web`      | `GET http://127.0.0.1:4001/api/health` via Node `fetch` | Process up (plain `ok` text)                                               |
| `timestate-worker`   | `GET http://127.0.0.1:4002/health` via Node `fetch`     | **503** if Postgres, MinIO, or pg-boss ping fails                          |

RPC dependency detail (`health.db.ok`, …) is separate — see [Health](health.md). Web **`GET /api/health`** and worker **`GET /health`** are load-balancer / Compose probes.

```bash
docker compose -f src/infra/compose/docker-compose.yml \
  --project-directory src/infra/compose ps
curl -sf -o /dev/null -w '%{http_code}\n' http://localhost:4002/health
```

## Restart policies

Every service in `src/infra/compose/services/*/compose.yml` sets **`restart: unless-stopped`**:

| Service                              | Recover after crash?                                     | After `docker compose stop` / `down`?   |
| ------------------------------------ | -------------------------------------------------------- | --------------------------------------- |
| web, worker, postgres, minio, ollama | Yes — Docker restarts the container if the process exits | No — stays stopped until you `up` again |

That is the default for local dev: crashed processes come back without manual `docker start`, but a deliberate `compose down` does not bring containers back on the next daemon reboot.

Use `docker compose … ps` and `docker inspect --format '{{.State.Restarting}}' <container>` when debugging restart loops. Do not use `restart: always` here — it would restart containers you intentionally stopped.

## Self-healing

How the stack **detects** problems and **recovers** without manual `docker start` for every failure:

| Situation                                      | Detection                                | Recovery (default)                                                                                                    |
| ---------------------------------------------- | ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Process crash / OOM exit                       | Container exits                          | **`restart: unless-stopped`** starts a new container                                                                  |
| Container missing (never created or removed)   | `compose ps` shows absent                | **`docker compose up -d`** reconciles desired state                                                                   |
| Dependency not ready at boot                   | Healthcheck **starting** / **unhealthy** | **`depends_on: service_healthy`** delays web/worker until Postgres/MinIO are healthy                                  |
| Still running but **unhealthy** (failed probe) | `compose ps` → `(unhealthy)`             | Not restarted by Docker alone — use optional [**autoheal**](#optional-autoheal) or `docker compose restart <service>` |

**Reconcile the full stack** (safe to run on a schedule or after reboot):

```bash
docker compose -f src/infra/compose/docker-compose.yml \
  --project-directory src/infra/compose up -d
```

Data survives recovery — [Persistent storage](#persistent-storage).

### Optional autoheal

[`timestate-autoheal`](../src/infra/compose/services/autoheal/compose.yml) (Compose profile **`autoheal`**) watches containers labeled **`com.timestate.autoheal=true`** and **restarts** them when they stay **unhealthy**. It only affects this project’s labeled services, not other Docker workloads on the host.

```bash
docker compose -f src/infra/compose/docker-compose.yml \
  --project-directory src/infra/compose \
  --profile autoheal up -d timestate-autoheal
```

Requires access to `/var/run/docker.sock` on the machine running Compose. Use only on trusted dev hosts.

## Run the full stack

From the repo root (loads `src/infra/compose/.env` via `--project-directory`):

```bash
cp src/infra/compose/.env.example src/infra/compose/.env
cp src/infra/compose/services/web/.env.example src/infra/compose/services/web/.env
cp src/infra/compose/services/worker/.env.example src/infra/compose/services/worker/.env

docker compose -f src/infra/compose/docker-compose.yml \
  --project-directory src/infra/compose up -d --build
```

Check status:

```bash
docker compose -f src/infra/compose/docker-compose.yml --project-directory src/infra/compose ps
curl -s http://localhost:4001/api/health
curl -s http://localhost:4002/
```

**Auth (Better Auth)** — after `timestate-web` is healthy, API smoke: `./src/infra/scripts/compose-verify-web-auth.sh`. UI: `http://localhost:4001/en-IN/auth/sign-up` then `/en-IN/auth/sign-in` — [Auth](auth.md).

Stop everything:

```bash
docker compose -f src/infra/compose/docker-compose.yml --project-directory src/infra/compose down
```

(`down` without **`-v`** keeps named volumes — see [Persistent storage](#persistent-storage).)

## Persistent storage

**Web** and **Worker** are stateless images (no data volumes). **Postgres**, **MinIO**, and **Ollama** mount **named volumes** so data survives `compose up --force-recreate`, image rebuilds, and container replacement:

| Named volume (Compose key) | Service  | Mount in container    | What persists                    |
| -------------------------- | -------- | --------------------- | -------------------------------- |
| `timestate-postgres-data`  | postgres | `/var/lib/postgresql` | Database files (PG 18/19 layout) |
| `timestate-minio-data`     | minio    | `/data`               | Buckets and objects              |
| `timestate-ollama-data`    | ollama   | `/root/.ollama`       | Pulled models and Ollama state   |

```bash
docker volume ls --filter name=timestate
docker compose -f src/infra/compose/docker-compose.yml \
  --project-directory src/infra/compose up -d --force-recreate timestate-postgres
```

- **`docker compose down`** — containers removed; **volumes kept** (data remains).
- **`docker compose down -v`** — **deletes** named volumes in this project; destroys local DB/MinIO/Ollama data. Avoid unless you intend a clean slate.

Host dev (`pnpm dev`) uses the same URLs as Compose (`localhost:4003`, etc.) and reads/writes the data in these volumes when infra containers are running.

**Backups & DR** — [backup service](../src/infra/compose/services/backup/), [scripts](../src/infra/scripts/), archives in [data/backups](../src/infra/data/) — see [Backups](backups.md).

## Layout

```
src/infra/compose/
  docker-compose.yml    # name: timestate
  services/
    web/      → timestate-web :4001
    worker/   → timestate-worker :4002
    postgres/ → timestate-postgres :4003
    minio/    → timestate-minio :4004 (API), :4005 (console)
    ollama/   → timestate-ollama :4006 (profile ollama)
    backup/   → timestate-backup (profile backup) → archives under src/infra/data/backups/
```

Host dev (`pnpm --filter @timestate/web dev`): same HTTP routes on `PORT` from `src/apps/<app>/.env`.

## Shared infra
