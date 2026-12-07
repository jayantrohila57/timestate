# feature/api-host

Wires **Timestate API host** runtime: env, DB, S3, Ollama, auth, object storage, shutdown hooks, and `createRpcContext` for oRPC (includes `createRequestIntl` → `display` / `localizeError` on `TimestateRpcContext`).

Apps keep `appRouter` and call `getApiHostRuntime({ rootDir })` + Fastify listen. Fastify/oRPC mount lives in `@timestate/packages/fastify` and `@timestate/packages/rpc`.

## Layout (`src/`)

| Folder   | Role                |
| -------- | ------------------- |
| `api/`   | RPC context factory |
| `core/`  | runtime bootstrap   |
| `types/` | runtime types       |
