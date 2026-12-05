# Time (`@timestate/packages/time`)

Parsing, formatting, time zones, and a testable clock. Use for RPC payloads, audit timestamps, and Postgres `timestamptz` interop.

## Decisions

| Topic             | Choice                                                                            |
| ----------------- | --------------------------------------------------------------------------------- |
| Layer             | **`packages/time`** — consumers import this API only (not Luxon directly)         |
| Library           | [Luxon](https://github.com/moment/luxon) (IANA zones, ISO 8601, Node + browser)   |
| Canonical instant | **UTC** (`DateTime` in UTC) for storage and logs                                  |
| Wire format       | ISO 8601 strings on RPC; `Date` at DB boundaries via `toJsDate` / `fromJsDateUtc` |
| Testability       | Injectable `Clock` (`systemClock`, `createFixedClock`)                            |

## Capabilities

| API                                                 | Use                             |
| --------------------------------------------------- | ------------------------------- |
| `nowUtc`, `Clock`                                   | Current instant (mock in tests) |
| `parseIso`, `toIsoUtc`, `toIso`                     | Round-trip ISO strings          |
| `fromJsDateUtc`, `toJsDate`                         | Drizzle / `new Date()` interop  |
| `inZone`, `isValidTimeZone`                         | Display and user-local walls    |
| `isBefore`, `isAfter`, `minDateTime`, `maxDateTime` | Ordering                        |
| `ianaTimeZoneSchema`, `isoDateTimeStringSchema`     | Zod at API edges                |

## Import

```ts
import {
  nowUtc,
  parseIso,
  toIsoUtc,
  fromJsDateUtc,
  toJsDate,
  inZone,
  isoDateTimeStringSchema,
} from "@timestate/packages/time";
```

Workspace filter: `@timestate/packages-time`.

## Examples

**Persist audit time (UTC):**

```ts
const occurredAt = toJsDate(nowUtc());
```

**Parse client ISO with zone:**

```ts
const dt = parseIso("2026-12-06T10:15:00+05:30");
return toIsoUtc(dt); // normalize for storage
```

**Tests:**

```ts
const clock = createFixedClock(parseIso("2026-01-01T00:00:00.000Z"));
expect(nowUtc(clock).toISO()).toBe("2026-01-01T00:00:00.000Z");
```

## Related

- [Database](database.md) — `timestamptz` columns
- [Audit](audit.md) — `occurredAt`
- [Errors](errors.md) — validate with Zod schemas before handlers
