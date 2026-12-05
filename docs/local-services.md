# Local services

[Docker Compose](../src/infra/compose/docker-compose.yml) is the entry point. Each **service** lives in its own folder under [`services/`](../src/infra/compose/services/) (`compose.yml`, `Dockerfile`, `.env`). See [App containers](compose-apps.md) for Web and Worker.

## Infra environment file

- Copy [`.env.example`](../src/infra/compose/.env.example) to `src/infra/compose/.env`.
- Use it for **shared** stack variables (e.g. `POSTGRES_*` when you add a database).
- **No Zod** — Compose reads files directly.

From the repo root:

```bash
docker compose -f src/infra/compose/docker-compose.yml up -d
```

When you add a service, add a folder under `services/`, wire it in `include` in `docker-compose.yml`, then document it here.
