# Ollama (local LLM)

Ollama runs in Docker under [Compose](../src/infra/compose/docker-compose.yml). Apps do not install Ollama on the host. Pull models **inside** the `timestate-ollama` container (data persists on `timestate-ollama-data`).

Ollama reachability on RPC is **`health.ai.ok`** / **`health.ai.summary`** ([Health](health.md)). Product AI (`chat`, `embed`, …) will use **`feature/ai`** — see [AI](ai.md). Do not add separate Next.js or `/api/llm` HTTP routes.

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

### Test models (local smoke)

| Role       | Tag                          | Purpose                                       |
| ---------- | ---------------------------- | --------------------------------------------- |
| Chat       | `smollm2:135m-instruct-q4_0` | Small instruct model for generate/chat probes |
| Embeddings | `embeddinggemma:300m`        | Embedding vectors for search probes           |

```bash
docker exec timestate-ollama ollama pull smollm2:135m-instruct-q4_0
docker exec timestate-ollama ollama pull embeddinggemma:300m
docker exec timestate-ollama ollama list
```

Constants `OLLAMA_TEST_CHAT_MODEL` and `OLLAMA_TEST_EMBED_MODEL` live in `@timestate/packages/ollama`. With Ollama reachable on `OLLAMA_INTEGRATION_URL` (default `http://localhost:4006`), `src/packages/ollama` integration tests verify tags, generate, and embed.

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

`createOllamaClient`, `pingOllama`, and `listOllamaModels` live in `@timestate/packages/ollama`. Web puts the client on [RPC context](rpc.md) as `context.ollama`.

Package agents guide: [src/packages/ollama/AGENTS.md](../src/packages/ollama/AGENTS.md). File names: [Libraries](libraries.md#srcpackages-file-names). Run [verification](verification.md) after changing compose or the ollama package.
