# @timestate/packages/time

Date/time parsing, UTC formatting, IANA zones, injectable clock, Zod schemas. Implementation: Luxon (not imported by apps directly).

**Import:** `@timestate/packages/time` · **Filter:** `@timestate/packages-time`

## Layout (`src/`)

| File              | Role                                                 |
| ----------------- | ---------------------------------------------------- |
| `time.clock.ts`   | `Clock`, `nowUtc`, `createFixedClock`                |
| `time.parse.ts`   | `parseIso`, `tryParseIso`                            |
| `time.format.ts`  | `toIsoUtc`, `toIso`                                  |
| `time.convert.ts` | `fromJsDateUtc`, `toJsDate`                          |
| `time.zone.ts`    | `inZone`, `isValidTimeZone`, `UTC`                   |
| `time.compare.ts` | `isBefore`, `isAfter`, `minDateTime`, `maxDateTime`  |
| `time.schema.ts`  | Zod ISO + IANA zone                                  |
| `time.types.ts`   | Re-exports `DateTime`, `Duration` for typed handlers |
| `index.ts`        | Public API                                           |

## Guides

[Time](../../../docs/time.md) · [Libraries](../../../docs/libraries.md)

## After changes

`pnpm --filter @timestate/packages-time test` · repo root `pnpm verify`
