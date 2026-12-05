# Local services

[Docker Compose](../src/infra/compose/docker-compose.yml) is the entry point. Each **service** lives under [`services/`](../src/infra/compose/services/) (`compose.yml`, and for apps also `Dockerfile` + `.env`). See [App containers](compose-apps.md) for Web and Worker.

## Infra environment file

- Copy [`.env.example`](../src/infra/compose/.env.example) to `src/infra/compose/.env`.
- Variables here drive **shared** services (`POSTGRES_*` for Postgres). Not loaded by Node apps or Zod.
- Run Compose with project directory `src/infra/compose` so this `.env` is picked up:

**Full stack** (Postgres + Web + Worker): see [App containers](compose-apps.md#run-the-full-stack).

Postgres only:

```bash
docker compose -f src/infra/compose/docker-compose.yml --project-directory src/infra/compose up -d timestate-postgres
```

## PostgreSQL (`timestate-postgres`)

| Item            | Value                                                                               |
| --------------- | ----------------------------------------------------------------------------------- |
| Compose service | `timestate-postgres`                                                                |
| Container       | `timestate-postgres`                                                                |
| Image           | `postgres:17-alpine`                                                                |
| Host port       | `4003` → container `5432` (override with `POSTGRES_PORT`)                           |
| Data volume     | `timestate-postgres-data`                                                           |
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

When you add another service, add a folder under `services/`, add it to `include` in `docker-compose.yml`, then document it here.
