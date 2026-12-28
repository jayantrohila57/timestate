import { describe, expect, it } from "vitest";

import { createActionRegistry, defineModuleActions } from "@timestate/feature-actions";

import { createMemoryAuditStore } from "../adapters/audit.memory.js";
import { createAuditRecorder } from "./audit.recorder.js";

const bankActions = defineModuleActions("bank", [
  {
    id: "create.bank",
    name: "Create",
    description: "Create",
    resource: "bank",
    operation: "create",
    audit: true,
  },
  {
    id: "list.bank",
    name: "List",
    description: "List",
    resource: "bank",
    operation: "list",
    audit: false,
  },
]);

describe("createAuditRecorder", () => {
  const registry = createActionRegistry(bankActions);
  const store = createMemoryAuditStore();
  const recorder = createAuditRecorder({ store, registry });

  it("appends when action is auditable", async () => {
    const recorded = await recorder.record({ actionId: "create.bank", actorId: "u1" });
    expect(recorded).toBe(true);
    expect(store.records).toHaveLength(1);
    expect(store.records[0]?.actionId).toBe("create.bank");
  });

  it("skips non-auditable actions", async () => {
    const recorded = await recorder.record({ actionId: "list.bank" });
    expect(recorded).toBe(false);
    expect(store.records).toHaveLength(1);
  });
});
