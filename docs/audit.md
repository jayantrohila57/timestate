# Audit (action log)

Durable **who did which action when** records for operations marked `audit: true` in the [Actions](actions.md) registry.

**Library:** [`@timestate/packages/audit`](../src/packages/audit/)  
**Table:** `audit_log` in [Database](database.md) (Postgres via Drizzle)

## Decisions

| Topic   | Choice                                                                 |
| ------- | ---------------------------------------------------------------------- |
| Trigger | `createAuditRecorder` after successful mutations                       |
| Gating  | Skip when `action.audit === false` (requires action registry)          |
| Fields  | `actionId`, `actorId`, `executionId`, optional target + `metadata`     |
| Stores  | `createMemoryAuditStore` (tests); `createDrizzleAuditStore` (Postgres) |
| Events  | Separate — audit is storage; [Events](events.md) are bus messages      |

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
