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

Web and Worker run a small HTTP server on `PORT`: `GET /health` → `ok`, `GET /` → greeting or worker message. They use `restart: unless-stopped` and wait for healthy Postgres (`depends_on`).

Labels on each service: `com.timestate.service`, `com.timestate.port`.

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
curl -s http://localhost:4001/health
curl -s http://localhost:4002/
```

Stop everything:

```bash
docker compose -f src/infra/compose/docker-compose.yml --project-directory src/infra/compose down
```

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
```

Host dev (`pnpm --filter @timestate/web dev`): same HTTP routes on `PORT` from `src/apps/<app>/.env`.

## Shared infra
