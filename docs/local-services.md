# Local services

[Docker Compose](../src/infra/compose/docker-compose.yml) is the entry point. Each **service** lives under [`services/`](../src/infra/compose/services/) (`compose.yml`; app services also add `Dockerfile` + `.env` when you add packages under `src/apps/`). See [App containers](compose-apps.md).

Postgres, MinIO, and Ollama use **named volumes**, **`healthcheck`**, **`restart: unless-stopped`**, and optional **autoheal** for unhealthy containers — see [Persistent storage](compose-apps.md#persistent-storage), [Health checks](compose-apps.md#health-checks), [Restart policies](compose-apps.md#restart-policies), and [Self-healing](compose-apps.md#self-healing).

## Infra environment file

- Copy [`.env.example`](../src/infra/compose/.env.example) to `src/infra/compose/.env`.
- Variables here drive **shared** services (`POSTGRES_*`, `MINIO_*`). Not loaded by Node apps or Zod.
- Run Compose with project directory `src/infra/compose` so this `.env` is picked up:

**Shared infra** (Postgres, MinIO, optional Ollama): see [App containers](compose-apps.md#run-shared-infra).

Postgres only:

```bash
docker compose -f src/infra/compose/docker-compose.yml --project-directory src/infra/compose up -d timestate-postgres
```

## PostgreSQL (`timestate-postgres`)

| Item            | Value                                                                               |
| --------------- | ----------------------------------------------------------------------------------- |
| Compose service | `timestate-postgres`                                                                |
| Container       | `timestate-postgres`                                                                |
| Image           | `postgres:19-alpine` (digest-pinned in compose)                                     |
| Host port       | `4003` → container `5432` (override with `POSTGRES_PORT`)                           |
| Data volume     | `timestate-postgres-data` (mounted at `/var/lib/postgresql` for PG 18/19+)          |
| Config          | [services/postgres/compose.yml](../src/infra/compose/services/postgres/compose.yml) |

Defaults from `.env.example`: user/database `timestate`, password `localdev`.

**Host connection URL** (for app `.env` when you add `DATABASE_URL`):

```text
postgresql://timestate:localdev@localhost:4003/timestate
```

Start Postgres (detached, with healthcheck):

```bash
cp src/infra/compose/.env.example src/infra/compose/.env
docker compose -f src/infra/compose/docker-compose.yml --project-directory src/infra/compose up -d timestate-postgres
docker compose -f src/infra/compose/docker-compose.yml --project-directory src/infra/compose ps
```

Stop:

```bash
docker compose -f src/infra/compose/docker-compose.yml --project-directory src/infra/compose stop timestate-postgres
```

## MinIO (`timestate-minio`)

| Item            | Value                                                                         |
| --------------- | ----------------------------------------------------------------------------- |
| Compose service | `timestate-minio`                                                             |
| Container       | `timestate-minio`                                                             |
| Image           | `cgr.dev/chainguard/minio` (digest-pinned in compose)                         |
| S3 API          | host `4004` → container `9000` (override with `MINIO_API_PORT`)               |
| Web console     | host `4005` → container `9001` (override with `MINIO_CONSOLE_PORT`)           |
| Data volume     | `timestate-minio-data`                                                        |
| Config          | [services/minio/compose.yml](../src/infra/compose/services/minio/compose.yml) |

The public `minio/minio` image was removed from Docker Hub; local dev uses the Chainguard community build (S3-compatible, same env vars and console).

Defaults from `.env.example`: root user `timestate`, password `localdev` (`MINIO_ROOT_USER` / `MINIO_ROOT_PASSWORD`).

**S3 endpoint** (for SDKs and CLI on the host):

```text
http://localhost:4004
```

**Web console:** [http://localhost:4005](http://localhost:4005) — sign in with the root credentials above, then create buckets (e.g. `timestate`) in the UI.

When you wire apps, use the same access key and secret in app env (not Zod yet). Typical local settings: path-style URLs, region `us-east-1`. Example:

```text
S3_ENDPOINT=http://localhost:4004
AWS_ACCESS_KEY_ID=timestate
AWS_SECRET_ACCESS_KEY=localdev
AWS_REGION=us-east-1
```

MinIO only:

```bash
cp src/infra/compose/.env.example src/infra/compose/.env
docker compose -f src/infra/compose/docker-compose.yml --project-directory src/infra/compose up -d timestate-minio
curl -sf http://localhost:4004/minio/health/live
```

Stop:

```bash
docker compose -f src/infra/compose/docker-compose.yml --project-directory src/infra/compose stop timestate-minio
```

## Ollama (`timestate-ollama`)

Optional LLM runtime (no models until you `ollama pull` inside the container; models persist on `timestate-ollama-data`). Ollama reachability via RPC `health.ai.*` — [Health](health.md), [Ollama](ollama.md).

| Item            | Value                                                                           |
| --------------- | ------------------------------------------------------------------------------- |
| Compose service | `timestate-ollama` (profile **`ollama`**)                                       |
| Container       | `timestate-ollama`                                                              |
| Host port       | `4006` → `11434` (`OLLAMA_PORT`)                                                |
| Volume          | `timestate-ollama-data`                                                         |
| Config          | [services/ollama/compose.yml](../src/infra/compose/services/ollama/compose.yml) |

```bash
docker compose -f src/infra/compose/docker-compose.yml \
  --project-directory src/infra/compose \
  --profile ollama up -d timestate-ollama
curl -sf http://localhost:4006/api/tags
```

When you add another service, add a folder under `services/`, add it to `include` in `docker-compose.yml`, then document it here.

## Direct local Web development

Use `http://localhost:4000` for Web and `http://localhost:4001` for the direct API. Run the native dev processes with `pnpm --filter @timestate/timestate-web dev` and `pnpm --filter @timestate/timestate-api dev`. Web binds loopback and Vite forwards browser JSON, auth and SSE routes (`/api/rpc`, `/api/rest`, `/api/auth`) to `127.0.0.1:4001` without rewriting credentials or trusting arbitrary origins. Browser `VITE_API_ORIGIN` and `VITE_WEB_ORIGIN` both use `http://localhost:4000`. The MCP issuer/resource remains `http://localhost:4001`; MCP/OAuth discovery are not proxied. Local development HTTP is loopback-only; production deployments must configure their actual HTTPS origins and secrets. Do not change existing system DNS or certificate trust. Stateful services and volumes are independent.
