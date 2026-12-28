import { describe, expect, it } from "vitest";

import { HEALTH_COMPONENTS } from "./health.constants.js";
import { healthSummaryData } from "./health.utils.js";

describe("health.utils", () => {
  it("builds summary payloads", () => {
    expect(healthSummaryData(true, HEALTH_COMPONENTS.db)).toEqual({ ok: true, component: "db" });
  });
});
