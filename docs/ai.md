# AI (oRPC + AI SDK + Ollama)

All application AI traffic will go through **`/api/rpc`** on Web — not separate Next.js or `/api/llm` routes. The UI will use [AI SDK](https://ai-sdk.dev/) with [oRPC as transport](https://orpc.dev/docs/integrations/ai-sdk) (v7+): streaming via `streamToAsyncIteratorObject` on the server and a custom `useChat` transport on the client.

Inference runs against [Ollama](ollama.md) in Docker (`OLLAMA_BASE_URL`). For local smoke tests, pull **`smollm2:135m-instruct-q4_0`** (chat) and **`embeddinggemma:300m`** (embed) inside the container — see [Ollama](ollama.md#test-models-local-smoke).

Ollama reachability on RPC is **`health.ai.ok`** / **`health.ai.summary`** ([Health](health.md)), not a separate `ai.health` procedure.

## Data flow (planned)

```mermaid
flowchart LR
  UI["Next.js UI · useChat"]
  Client["oRPC client"]
  RPC["/api/rpc"]
  BizMod["business module"]
  Feature["feature/ai"]
  Core["AI SDK Core"]
  Ollama["Ollama :11434"]

  UI --> Client
  Client --> RPC
  RPC --> BizMod
  BizMod --> Feature
  Feature --> Core
  Core --> Ollama
```

## Planned product surface

| Capability   | Status  | Purpose                          | Response  |
| ------------ | ------- | -------------------------------- | --------- |
| `models`     | Planned | Tags / available models          | JSON      |
| `embed`      | Planned | Embeddings for files / search    | Vector    |
| `generate`   | Planned | Text generation                  | JSON      |
| `structured` | Planned | Structured metadata (Zod output) | JSON      |
| `chat`       | Planned | Conversation                     | Streaming |

**`feature/ai`** will hold AI SDK / Ollama helpers; **business modules** will expose oRPC procedures that call that feature. Procedure names and routers are TBD when the first feature ships.

## Packages

| Package                      | Role                                             |
| ---------------------------- | ------------------------------------------------ |
| `@timestate/packages/ollama` | HTTP client, `pingOllama`, `OLLAMA_BASE_URL` Zod |
| `@timestate/module/health`   | `health.ai.*` Ollama ping only                   |
| `@timestate/packages/rpc`    | Context includes `ollama` client                 |

Planned: `feature/ai`, catalog deps `ai`, `@ai-sdk/ollama` (or OpenAI-compatible provider), `@orpc/ai-sdk`.

## Auth

Follow [oRPC](rpc.md): streaming and mutating AI procedures will use **`protectedProcedure`** once auth exists. **`health.ai.*`** stays public.

Run [verification](verification.md) after adding AI dependencies or routers.
