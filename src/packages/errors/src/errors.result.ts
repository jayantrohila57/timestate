import type { Result, TimestateProblem } from "./errors.types.js";

export function ok<T>(value: T): Result<T> {
  return { ok: true, value };
}

export function fail<T = never>(problem: TimestateProblem): Result<T> {
  return { ok: false, problem };
}

export function isOk<T>(result: Result<T>): result is { ok: true; value: T } {
  return result.ok === true;
}

export function isFail<T>(result: Result<T>): result is { ok: false; problem: TimestateProblem } {
  return result.ok === false;
}
