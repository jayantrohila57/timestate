import { describe, expect, it } from "vitest";

import { WIRING_FIXTURE_EVENTS } from "./wiring-fixture.constants.js";
import { wiringFixtureEvents } from "./wiring-fixture.events.js";

describe("@timestate/module-wiring-fixture", () => {
  it("registers the harness mutation event", () => {
    expect(wiringFixtureEvents.events.map((event) => event.id)).toEqual([
      WIRING_FIXTURE_EVENTS.mutated,
    ]);
  });
});
