import type { Result, TimestateProblem } from "./errors.types.js";

import { fromUnknown } from "./errors.problem.js";
import { fail, ok } from "./errors.result.js";

/** Runs `fn` and returns a `Result`. Catches only to convert foreign throws — do not throw in app code. */
export async function tryAsync<T>(
  fn: () => Promise<T>,
  onError?: (err: unknown) => TimestateProblem,
): Promise<Result<T>> {
  try {
    return ok(await fn());
  } catch (err) {
    return fail(onError ? onError(err) : fromUnknown(err));
  }
}
