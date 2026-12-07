# Errors (Result + envelope, no throw)

Operational failures are **values**, not thrown exceptions. **Request–response** oRPC uses a fixed client input shell, server-provided headers, and a fixed output envelope. **Streaming** and **realtime subscriptions** use separate typed contracts (not this envelope).

**Library:** [`@timestate/packages/errors`](../src/packages/errors/) — stable `error.code` strings are **`ERROR_CODES`** in `errors.codes.ts`.  
**RPC:** [`runEnvelope`](../src/packages/rpc/src/rpc.envelope.ts) in `@timestate/packages/rpc`

## Fixed client input

The oRPC client sends only:

```ts
{
  query: Record<string, unknown>; // per-procedure Zod, default {}
  params: Record<string, unknown>; // per-procedure Zod, default {}
  body: unknown; // per-procedure Zod (required shape per route)
}
```

Define once per route with `rpcProcedureInput({ query?, params?, body })`:

- **`schema`** — strict validation inside `runEnvelope` (`safeParse` → `status: failed`, no throw).
- **`clientSchema`** — pass to `.input(...)` so `InferRouterInputs` stays type-safe; oRPC does **not** validate at the boundary (passthrough).

Unknown keys (including client `headers`) are rejected by `.strict()` on the wire schema.

## Headers (server only)

HTTP headers come from **`context.headers`** on `TimestateRpcContext`, filled by the adapter via [`readRpcRequestHeaders`](../src/packages/rpc/src/rpc.headers.ts). Handlers see them on `RpcProcedureRequest`:

```ts
runEnvelope(context, meta, myProcedureInput, input, (req) => {
  // req.query, req.params, req.body — from client
  // req.headers — from incoming HTTP only
});
```

**Never trust client-supplied headers for authentication** — read `context.headers` / `req.headers` only. Future auth middleware should parse cookies or `Authorization` here, not from RPC input.

## Fixed output (request–response RPC only)

```ts
{
  status: "success" | "failed" | "error";
  message: string;           // toast / copy — default "" on success()
  data: T | null;
  error: { code: string; details?: unknown } | null;
}
```

| `status`  | Meaning                                                             | Pino                    | UI                                                                           |
| --------- | ------------------------------------------------------------------- | ----------------------- | ---------------------------------------------------------------------------- |
| `success` | Completed; use `data`                                               | `info` (`rpc response`) | Render success state                                                         |
| `failed`  | Expected failure (validation, auth, business rule, dependency down) | `warn` (`rpc failed`)   | Toast when `message` is non-empty (prefer localized copy from API when sent) |
| `error`   | Unexpected failure (safety net in `runEnvelope`)                    | `error` (`rpc error`)   | Toast from `message`                                                         |

**Success messages:** `success(data)` defaults `message` to `""` so reads do not spam toasts. Pass an explicit string for mutations, e.g. `success(data, "File uploaded successfully")`.

## Layers

| Layer                      | Pattern                                                                                                       |
| -------------------------- | ------------------------------------------------------------------------------------------------------------- |
| **`packages/*`**           | `Result<T>` for IO; `tryAsync` only at foreign boundaries.                                                    |
| **Services / controllers** | Branch on `Result`; return `TimestateResponse<T>` via `failed()` / `success()` — **no `throw`**.              |
| **oRPC routes**            | `.input(def.clientSchema).output(timestateResponseSchema(dataSchema))` + `runEnvelope(..., def, input, ...)`. |
| **Auth**                   | `unauthorizedResponse()` → `failed("Unauthorized", { code: "UNAUTHORIZED" })` — no `ORPCError` throw.         |
| **Permissions**            | `forbiddenResponse()` → `failed("Forbidden", { code: "FORBIDDEN" })` — [Permissions](permissions.md).         |
| **Worker `/health`**       | Map `Result` to HTTP status (unchanged).                                                                      |

## oRPC route template

```ts
export const myProcedureInput = rpcProcedureInput({ body: myBodySchema });

export const myRoute = publicProcedure
  .input(myProcedureInput.clientSchema)
  .output(timestateResponseSchema(myDataSchema))
  .handler(({ context, input }) =>
    runEnvelope(context, { procedure: "my.proc" }, myProcedureInput, input, (req) =>
      myController.run(context, req.body),
    ),
  );
```

Client: `switch (response.status)` — bind `response.data`; toast `response.message` when non-empty. Send `Timestate-Locale` (and optional display headers) on API calls so the server can fill `message` from `Errors.*` — [Internationalization](i18n.md#api-requests-locale-aware-messages).

**Web (`@timestate/timestate-web`):** `timestateRpcCall` posts the fixed input shell to `/api/rpc/*` and parses `{ json: envelope }` from oRPC. Use `envelopeFeedbackMessage(preferences, envelope)` when `message` is empty — it maps `error.code` through the same `Errors.*` catalog as the API (`localizeErrorMessage`). Bank fixture HTTP uses `parseEnvelopeResponse` for direct JSON envelopes (no oRPC wrapper).

## Stable `error.code` values

Define and import from `ERROR_CODES` in `@timestate/packages/errors` — do not invent parallel strings in apps or docs.

| Code                | Typical source                                         |
| ------------------- | ------------------------------------------------------ |
| `VALIDATION_FAILED` | `runEnvelope` / `validationFailedFromZod` on RPC input |
| `UNAUTHORIZED`      | `unauthorizedResponse()` — no session                  |
| `FORBIDDEN`         | `forbiddenResponse()` — session present, policy denies |

`VALIDATION_ERROR` exists in `ERROR_CODES` for non-RPC or legacy callers only; **oRPC validation uses `VALIDATION_FAILED`.**

## Not this envelope

| Transport                          | Contract                                                     |
| ---------------------------------- | ------------------------------------------------------------ |
| HTTP request–response `/api/rpc`   | `{ status, message, data, error }`                           |
| Streaming (SSE / AI streams, …)    | Separate stream schema — chunks/events, not the RPC envelope |
| Realtime subscriptions (WebSocket) | Separate subscription types — no `TimestateResponse` wrapper |

## Internal `Result<T>`

```ts
const ping = await pingDb(db);
if (!ping.ok) return failed(ping.problem.message, { code: ping.problem.code });
return success({ ok: true });
```

## Related

- [oRPC](rpc.md) — procedure layering
- [Health](health.md) — reference routes
- [Logger](logger.md)
