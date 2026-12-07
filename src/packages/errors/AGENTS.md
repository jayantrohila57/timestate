# @timestate/packages/errors

Result-based errors (`Result`, `TimestateProblem`) — no throwing for operational failures. See [Errors](../../../docs/errors.md).

**Import:** `@timestate/packages/errors` (apps) or `@timestate/packages-errors` (workspace builds) · **Filter:** `@timestate/packages-errors`

## Layout (`src/`)

| File                | Role                                         |
| ------------------- | -------------------------------------------- |
| `errors.types.ts`   | `Result`, `TimestateProblem`                 |
| `errors.codes.ts`   | `ERROR_CODES` — stable envelope `error.code` |
| `errors.result.ts`  | `ok`, `fail`, `isOk`, `isFail`               |
| `errors.catch.ts`   | `tryAsync` — absorb third-party throws       |
| `errors.problem.ts` | `fromUnknown`, `timestateProblemSchema`      |
| `index.ts`          | Re-exports only                              |

Registry helpers like `findDuplicateId` live in **`@timestate/packages/utils`**, not here.

## After changes

`pnpm --filter @timestate/packages-errors test` · repo root `pnpm verify`
