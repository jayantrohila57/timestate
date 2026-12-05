# Ollama (local LLM)

Ollama runs in Docker under [Compose](../src/infra/compose/docker-compose.yml). Apps do not install Ollama on the host. Model pulls come later (`ollama pull` inside the container).

Application access is through **`/api/rpc`** (`ai.health`, future `ai.chat` / `ai.embed`) — see [AI](ai.md). Do not add separate Next.js or `/api/llm` HTTP routes.

## Compose (`timestate-ollama`)

| Item        | Value                                                                           |
| ----------- | ------------------------------------------------------------------------------- |
| Service     | `timestate-ollama` (Compose profile **`ollama`**)                               |
| Container   | `timestate-ollama`                                                              |
| Image       | `ollama/ollama` (digest-pinned in compose)                                      |
| Host port   | `4006` → container `11434` (`OLLAMA_PORT`)                                      |
| Data volume | `timestate-ollama-data` → `/root/.ollama` (models when you pull them)           |
| Config      | [services/ollama/compose.yml](../src/infra/compose/services/ollama/compose.yml) |

Start Ollama only:

```bash
cp src/infra/compose/.env.example src/infra/compose/.env
docker compose -f src/infra/compose/docker-compose.yml \
  --project-directory src/infra/compose \
  --profile ollama up -d timestate-ollama
curl -sf http://localhost:4006/api/tags
```

Stop:

```bash
docker compose -f src/infra/compose/docker-compose.yml \
  --project-directory src/infra/compose stop timestate-ollama
```

## App configuration

| Context              | `OLLAMA_BASE_URL`               |
| -------------------- | ------------------------------- |
| Web on host          | `http://localhost:4006`         |
| Web in Compose stack | `http://timestate-ollama:11434` |

Set in [web `.env.example`](../src/apps/web/.env.example). Validated with `ollamaBaseUrlSchema` from [`@timestate/packages/ollama`](../src/packages/ollama).

## Client package

`createOllamaClient`, `pingOllama` live in `@timestate/packages/ollama`. Web puts the client on [RPC context](rpc.md) as `context.ollama`.

Run [verification](verification.md) after changing compose or the ollama package.
