# AI (oRPC + AI SDK + Ollama)

All application AI traffic goes through **`/api/rpc`** on Web — not separate Next.js or `/api/llm` routes. The UI uses [AI SDK](https://ai-sdk.dev/) with [oRPC as transport](https://orpc.dev/docs/integrations/ai-sdk) (v7+): streaming via `streamToAsyncIteratorObject` on the server and a custom `useChat` transport on the client.

Inference runs against [Ollama](ollama.md) in Docker (`OLLAMA_BASE_URL`). For local smoke tests, pull **`smollm2:135m-instruct-q4_0`** (chat) and **`embeddinggemma:300m`** (embed) inside the container — see [Ollama](ollama.md#test-models-local-smoke).

## Data flow

```mermaid
flowchart LR
  UI["Next.js UI · useChat"]
  Client["oRPC client"]
  RPC["/api/rpc"]
  AIRouter["ai router"]
  Core["AI SDK Core"]
  Ollama["Ollama :11434"]

  UI --> Client
  Client --> RPC
  RPC --> AIRouter
  AIRouter --> Core
  Core --> Ollama
```

## Procedures (`module/ai`)

| Procedure       | Status  | Purpose                          | Response  |
| --------------- | ------- | -------------------------------- | --------- |
| `ai.health`     | Shipped | Ollama reachability              | JSON      |
| `ai.models`     | Planned | Tags / available models          | JSON      |
| `ai.embed`      | Planned | Embeddings for files / search    | Vector    |
| `ai.generate`   | Planned | Text generation                  | JSON      |
| `ai.structured` | Planned | Structured metadata (Zod output) | JSON      |
| `ai.chat`       | Planned | Conversation                     | Streaming |

`module/ai` uses nested `health/` layers + `ai.router.ts` ([Libraries — modules](libraries.md#srcmodule-layout)). Long term, AI **tools** belong in `feature/ai`; business modules call that feature from their services.

## Packages

| Package                      | Role                                             |
| ---------------------------- | ------------------------------------------------ |
| `@timestate/packages/ollama` | HTTP client, `pingOllama`, `OLLAMA_BASE_URL` Zod |
| `@timestate/module/ai`       | `ai.*` oRPC procedures                           |
| `@timestate/packages/rpc`    | Context includes `ollama` client                 |

Planned catalog deps: `ai`, `@ai-sdk/ollama` (or OpenAI-compatible provider), `@orpc/ai-sdk` for streaming helpers and tools.

## Auth

Follow [oRPC](rpc.md): **`ai.health`** is public for now; **`ai.chat`**, **`ai.embed`**, and related mutating/streaming procedures will use **`protectedProcedure`** once auth exists.

Module agents guide: [src/module/ai/AGENTS.md](../src/module/ai/AGENTS.md). Run [verification](verification.md) after router or AI dependency changes.
