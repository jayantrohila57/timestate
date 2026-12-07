# Audit (action log)

Durable **who did which action when** records for operations marked `audit: true` in the [Actions](actions.md) registry.

**Library:** [`@timestate/feature/audit`](../src/feature/audit/)  
**Table:** `audit_log` in [Database](database.md) (Postgres via Drizzle)

## Decisions

| Topic   | Choice                                                                 |
| ------- | ---------------------------------------------------------------------- |
| Trigger | `createAuditRecorder` after successful mutations                       |
| Gating  | Skip when `action.audit === false` (requires action registry)          |
| Fields  | `actionId`, `actorId`, `executionId`, optional target + `metadata`     |
| Stores  | `createMemoryAuditStore` (tests); `createDrizzleAuditStore` (Postgres) |
| Events  | Separate — audit is storage; [Events](events.md) are bus messages      |

`@timestate/timestate-api` constructs `createDrizzleAuditStore` + `createAuditRecorder` at startup and passes `auditRecorder` on `TimestateRpcContext` ([Timestate API](timestate-api.md)). Phase-local permission checks use `src/wiring/`; domain mutations such as `bank.create` record audit in the module service after the Postgres write commits.

## Audit failure after commit

Domain mutations **do not roll back** when audit append fails after the database transaction commits. The default policy is:

1. Log a **warning** on the API logger with `actionId`, target id, and the error.
2. Return the successful mutation envelope to the caller (the row or side effect already persisted).
3. Do not publish compensating domain events solely because audit failed (event publish failures are also logged and non-fatal).

Operators should alert on repeated audit warnings and repair `audit_log` from application logs if needed. Integration coverage: `wiring.phase9.integration.test.ts` (“audit append fails after commit”).

## Record an action

```ts
await auditRecorder.record({
  actionId: "create.bank",
  actorId: user?.id,
  executionId,
  targetType: "bank",
  targetId: row.id,
});
```

Returns `false` when the action is not auditable; `true` when a row was appended.

## Build order

After [Events](events.md). Before [Realtime](realtime.md).

## Related

- [Actions](actions.md) — `audit` flag per action
- [Events](events.md) — domain facts after success
