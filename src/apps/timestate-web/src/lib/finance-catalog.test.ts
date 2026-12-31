import { describe, expect, it, vi } from "vitest";

import { type FinanceDomain, financeCatalogSchema } from "@timestate/packages-config/url-registry";

import { financeHref, resolveFinancePage } from "./finance-catalog";
import { buildNavigationCommands } from "./navigation-commands";

const text = { "en-IN": "Banking", "en-US": "Banking", "hi-IN": "बैंकिंग", "ur-IN": "بینکنگ" };
const node = {
  id: "domain:banking",
  slug: "banking",
  label: text,
  description: text,
  icon: "landmark",
  sortOrder: 0,
  rendererKey: "generic",
} as const;
const category = {
  ...node,
  id: "banking:accounts",
  slug: "bank-accounts",
  rendererKey: "bank-accounts",
} as const;
const newCategory = { ...category, id: "banking:new", slug: "new-category" };
const domain: FinanceDomain = { ...node, categories: [category, newCategory] };
describe("finance catalog", () => {
  it("keeps existing category paths and resolves newly catalogued categories dynamically", () => {
    expect(financeHref("en-IN", domain, category)).toBe("/en-IN/banking/bank-accounts");
    expect(financeHref("en-IN", domain, newCategory)).toBe("/en-IN/finance/banking/new-category");
    expect(resolveFinancePage("/en-IN/finance/banking/new-category", [domain])?.category).toEqual(
      newCategory,
    );
    expect(resolveFinancePage("/en-IN/banking/absent", [domain])).toBeNull();
    expect(resolveFinancePage("/en-IN/banking/bank-accounts", [])).toBeNull();
  });
  it("rejects arbitrary renderer keys", () => {
    expect(financeCatalogSchema.safeParse({ domains: [domain] }).success).toBe(true);
    expect(
      financeCatalogSchema.safeParse({ domains: [{ ...domain, rendererKey: "../../component" }] })
        .success,
    ).toBe(false);
  });
  it("uses enabled catalog entries in command navigation and rechecks them at invocation", () => {
    let current = { locale: "en-IN", roles: ["user"], finance: [domain] };
    const navigate = vi.fn();
    const commands = buildNavigationCommands(
      current,
      () => current,
      (key) => key,
      navigate,
    );
    const command = commands.find((c) => c.id === `finance:${newCategory.id}`);
    expect(command).toBeDefined();
    command?.run();
    expect(navigate).toHaveBeenCalledWith("/en-IN/finance/banking/new-category");
    current = { ...current, finance: [] };
    expect(() => command?.run()).toThrow("unavailable");
  });
});
