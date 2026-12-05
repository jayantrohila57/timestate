# Local services

[Docker Compose](../src/infra/compose/docker-compose.yml) starts local containers (database, cache, etc.).

## Infra environment file

- Copy [`.env.example`](../src/infra/compose/.env.example) to `src/infra/compose/.env`.
- Use it **only** for Compose (`env_file`, `${VAR}` in the compose file).
- **No Zod** and no `@timestate/config` — Docker reads the file directly.

Start services from the repo root:

```bash
docker compose -f src/infra/compose/docker-compose.yml up -d
```

When you add a service, document it here. Apps connect using their **own** [app `.env`](environment.md) (e.g. `DATABASE_URL` pointing at the published port).
