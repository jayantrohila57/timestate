# Infrastructure data flows

## API request and storage

```text
Browser SPA or local MCP client
  → Fastify host → REST / oRPC / MCP transport
  → authenticated request context → action and permission checks
  → independent module handler → repository / shared feature
  → PostgreSQL or private object storage
  → typed response envelope
```

The API host authenticates each request. Authorization checks the subject's current role and resource ownership; MCP also checks consented OAuth scopes for bearer access. Procedures use the same underlying domain handlers across the three transports. See [Auth](auth.md), [oRPC](rpc.md), [MCP](mcp.md), [Permissions](permissions.md) and [Object storage](object-storage.md).

## Events and asynchronous work

Module mutations persist required data, record audit outcomes and publish domain events according to their transaction boundary. The event bus can forward messages to the realtime hub; durable notifications use their own authenticated inbox and SSE subscription. Background queue capabilities and the API-hosted consumer supply an independent asynchronous execution foundation. See [Events](events.md), [Audit](audit.md), [Realtime](realtime.md), and [Queue](queue.md).

The [AI](ai.md) and [Ollama](ollama.md) integration guides cover the separate local inference foundation. Future integrations should preserve module boundaries rather than inventing a parallel authorization or storage path.

### Library system roots

Every owner receives six protected financial-domain root folders identified by stable `systemKey` values: `banking`, `credit_borrowing`, `retirement`, `investments`, `insurance`, and `payments`. Provisioning is idempotent and serialized by owner on folder reads and creates. Legacy roots retain their IDs, names and contents. An exact unique active root with a reserved name is adopted by changing only `systemKey`; ambiguous same-name roots remain intact and the key is skipped with a structured warning. The migration backfills existing accounts; lazy provisioning covers new accounts. New folders and explicit moves require a destination under a system root. System roots cannot be renamed, moved or deleted; the service applies identical checks for REST, RPC and MCP. Legacy roots can be read, and ordinary empty folders can still be removed; a legacy folder may be moved under a system root. `systemKey` is read-only in responses and nullable for ordinary folders. The seventh reserved root, `uncategorized`, is not a finance domain; it is provisioned by the same owner-scoped lifecycle for new unassigned uploads. The additive migration moved active root files lacking a category assignment to each owner’s own Uncategorized folder, preserving file IDs, original object keys, SHA-256, and other organized files.
