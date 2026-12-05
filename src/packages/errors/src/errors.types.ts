export type TimestateProblem = {
  code: string;
  message: string;
};

export type Result<T> = { ok: true; value: T } | { ok: false; problem: TimestateProblem };
