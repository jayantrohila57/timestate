import { defineModuleActions } from "@timestate/feature-actions";
import { z } from "zod";

export const bankActions = defineModuleActions("bank", [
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
    description: "List bank records visible to the caller",
    resource: "bank",
    operation: "list",
    audit: false,
    mcp: { enabled: true, name: "list_banks", readOnly: true },
  },
]);

export type BankActionId = (typeof bankActions.actions)[number]["id"];

const bankActionIds = bankActions.actions.map((action) => action.id) as [
  BankActionId,
  ...BankActionId[],
];

export const bankActionIdSchema: z.ZodType<BankActionId> = z.enum(bankActionIds);
