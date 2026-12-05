# App containers (Compose)

Compose project **`timestate`**. Each app has a folder under **`src/infra/compose/services/<app>/`** (`compose.yml`, `Dockerfile`, `.env`). The root [docker-compose.yml](../src/infra/compose/docker-compose.yml) `include`s those files. Build context is the **repo root**.

## Naming and ports

| Compose service    | Container name     | Image                    | Host → container port |
| ------------------ | ------------------ | ------------------------ | --------------------- |
| `timestate-web`    | `timestate-web`    | `timestate-web:local`    | `4001` → `4001`       |
| `timestate-worker` | `timestate-worker` | `timestate-worker:local` | `4002` → `4002`       |

Reserve **`4003+`** for future infra services in the same project. `PORT` is in each app’s Zod schema and in `services/<app>/.env.example`.

Web and Worker are still **one-shot** CLIs (no HTTP server yet). Port mappings and `EXPOSE` document the convention so a later HTTP listener can bind to `PORT`. Until then, published ports have nothing listening inside the container.

Labels on each service: `com.timestate.service`, `com.timestate.port`.

## Layout

```
src/infra/compose/
  docker-compose.yml    # name: timestate
  services/
    web/     → timestate-web :4001
    worker/  → timestate-worker :4002
```

## Web

```bash
cp src/infra/compose/services/web/.env.example src/infra/compose/services/web/.env
docker compose -f src/infra/compose/docker-compose.yml build timestate-web
docker compose -f src/infra/compose/docker-compose.yml run --rm timestate-web
```

## Worker

```bash
cp src/infra/compose/services/worker/.env.example src/infra/compose/services/worker/.env
docker compose -f src/infra/compose/docker-compose.yml build timestate-worker
docker compose -f src/infra/compose/docker-compose.yml run --rm timestate-worker
```

Host dev: `src/apps/web/.env` and `src/apps/worker/.env` use the same `PORT` defaults.

## Shared infra

Postgres and other stack services stay in the root compose [`.env`](../src/infra/compose/.env.example). See [Local services](local-services.md).
