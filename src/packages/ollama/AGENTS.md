# @timestate/packages/ollama

Ollama HTTP client (tags, ping, list models). **No** oRPC procedures here — Ollama reachability is `health.ai.*` in `module/health`. Generate/embed helpers will grow here before `feature/ai`.

**Import:** `@timestate/packages/ollama` · **Filter:** `@timestate/packages-ollama`

## Layout (`src/`)

| File                         | Role                           |
| ---------------------------- | ------------------------------ |
| `ollama.client.ts`           | `createOllamaClient`           |
| `ollama.env.ts`              | `ollamaBaseUrlSchema`          |
| `ollama.health.ts`           | `pingOllama`                   |
| `ollama.models.ts`           | `listOllamaModels`             |
| `ollama.types.ts`            | Shared types                   |
| `ollama.constants.ts`        | `OLLAMA_TEST_*` model tags     |
| `ollama.integration.test.ts` | Skips if Ollama down (`:4006`) |
| `index.ts`                   | Re-exports only                |

Naming: [Libraries — packages file names](../../../docs/libraries.md#srcpackages-file-names).

## Guides

[Ollama](../../../docs/ollama.md) · [AI](../../../docs/ai.md) · [Libraries](../../../docs/libraries.md)

## After changes

`pnpm --filter @timestate/packages-ollama test` · repo root `pnpm verify`
