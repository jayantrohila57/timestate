import type { HealthComponentId } from "./health.constants.js";

export type HealthSummaryData<T extends HealthComponentId = HealthComponentId> = {
  ok: boolean;
  component: T;
};

export function healthSummaryData<const T extends HealthComponentId>(
  ok: boolean,
  component: T,
): HealthSummaryData<T> {
  return { ok, component };
}
