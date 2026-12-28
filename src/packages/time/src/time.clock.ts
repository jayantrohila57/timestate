import type { DateTime as DateTimeType } from "./time.types.js";

import { DateTime } from "luxon";

export type Clock = {
  nowUtc(): DateTimeType;
};

export const systemClock: Clock = {
  nowUtc() {
    return DateTime.utc();
  },
};

export function createFixedClock(instant: DateTimeType): Clock {
  const fixed = instant.toUTC();
  return {
    nowUtc() {
      return fixed;
    },
  };
}

export function nowUtc(clock: Clock = systemClock): DateTimeType {
  return clock.nowUtc();
}
