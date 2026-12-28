import { z } from "zod";

import { defineModuleEvents } from "@timestate/feature-events";

import { WIRING_FIXTURE_EVENTS, WIRING_FIXTURE_MODULE_KEY } from "./wiring-fixture.constants.js";

/** Phase 5 API wiring harness — not mounted as production domain logic. */
export const wiringFixtureEvents = defineModuleEvents(WIRING_FIXTURE_MODULE_KEY, [
  {
    id: WIRING_FIXTURE_EVENTS.mutated,
    name: "Fixture record mutated",
    description: "A wiring harness record was committed in Postgres",
    resource: "fixture",
    verb: "mutated",
    payload: z.object({
      recordKey: z.string().min(1),
    }),
  },
]);
