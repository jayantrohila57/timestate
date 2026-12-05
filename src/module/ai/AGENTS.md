# @timestate/module/ai

oRPC **`ai.*`** on Web `/api/rpc` today (**`ai.health`**). Planned procedures (`ai.chat`, `ai.embed`, …) will call **`@timestate/feature/ai`** once that capability is split out; until then health uses `@timestate/packages/ollama` in the repository layer.

**Import:** `@timestate/module/ai` · **Filter:** `@timestate/module-ai`

## Layout (`src/`)

Same nested pattern as other modules:

```text
health/
  health.schema.ts … health.route.ts
ai.router.ts
index.ts
```

| Path           | Role                            |
| -------------- | ------------------------------- |
| `ai.router.ts` | `rpcBase.router({ health, … })` |
| `health/*`     | Ollama reachability procedure   |
| `index.ts`     | Re-exports                      |

Layout rules: [Libraries — modules](../../../docs/libraries.md#srcmodule-layout).

## Guides

[AI](../../../docs/ai.md) · [oRPC](../../../docs/rpc.md) · [Ollama](../../../docs/ollama.md) · [Libraries](../../../docs/libraries.md)

## After changes

`pnpm --filter @timestate/module-ai test` · repo root `pnpm verify`
