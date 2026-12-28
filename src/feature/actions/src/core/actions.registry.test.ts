import { describe, expect, it } from "vitest";

import {
  createActionRegistry,
  DuplicateActionError,
  defineModuleActions,
} from "./actions.registry.js";

const bank = defineModuleActions("bank", [
  {
    id: "create.bank",
    name: "Create Bank",
    description: "Create a new bank record",
    resource: "bank",
    operation: "create",
    audit: true,
  },
  {
    id: "list.bank",
    name: "List Banks",
    description: "List banks",
    resource: "bank",
    operation: "list",
    audit: false,
  },
]);

describe("defineModuleActions", () => {
  it("rejects duplicate ids in one module", () => {
    expect(() =>
      defineModuleActions("bank", [
        {
          id: "create.bank",
          name: "A",
          description: "A",
          resource: "bank",
          operation: "create",
          audit: true,
        },
        {
          id: "create.bank",
          name: "B",
          description: "B",
          resource: "bank",
          operation: "create",
          audit: false,
        },
      ]),
    ).toThrow(DuplicateActionError);
  });

  it("requires id to match operation.resource", () => {
    expect(() =>
      defineModuleActions("bank", [
        {
          id: "read.bank",
          name: "X",
          description: "X",
          resource: "bank",
          operation: "create",
          audit: false,
        },
      ]),
    ).toThrow();
  });
});

describe("createActionRegistry", () => {
  it("aggregates modules and resolves actions", () => {
    const registry = createActionRegistry(bank);
    expect(registry.has("create.bank")).toBe(true);
    expect(registry.require("create.bank").permission).toBe("create.bank");
    expect(registry.list()).toHaveLength(2);
  });

  it("detects duplicate ids across modules", () => {
    const other = defineModuleActions("ledger", [
      {
        id: "create.bank",
        name: "Duplicate",
        description: "Collision",
        resource: "bank",
        operation: "create",
        audit: true,
      },
    ]);
    expect(() => createActionRegistry(bank, other)).toThrow(DuplicateActionError);
  });
});
