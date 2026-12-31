import { z } from "zod";

export const financeIcons = [
  "landmark",
  "wallet",
  "piggy-bank",
  "credit-card",
  "lock-keyhole",
  "chart-no-axes-combined",
  "calendar-clock",
  "chart-line",
  "chart-pie",
  "chart-candlestick",
  "banknote",
  "coins",
  "house",
  "shield-check",
  "heart-pulse",
  "car",
  "luggage",
  "smartphone",
  "wallet-cards",
  "arrow-left-right",
  "building-2",
] as const;
export const financeRenderers = [
  "generic",
  "bank-accounts",
  "deposits",
  "credit-borrowing",
  "retirement",
  "investments",
  "insurance",
  "payments",
] as const;
const localized = z.object({
  "en-IN": z.string().min(1).max(500),
  "en-US": z.string().min(1).max(500),
  "hi-IN": z.string().min(1).max(500),
  "ur-IN": z.string().min(1).max(500),
});
const slug = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  .max(80);
const financeNode = z.object({
  id: z.string().min(1).max(160),
  slug,
  label: localized,
  description: localized,
  icon: z.enum(financeIcons),
  sortOrder: z.number().int().nonnegative(),
  rendererKey: z.enum(financeRenderers),
});
export const financeCategorySchema = financeNode;
export const financeDomainSchema = financeNode.extend({
  categories: z.array(financeCategorySchema).max(100),
});
export const financeCatalogSchema = z.object({ domains: z.array(financeDomainSchema).max(50) });
export type FinanceCatalog = z.infer<typeof financeCatalogSchema>;
export type FinanceDomain = z.infer<typeof financeDomainSchema>;
export type FinanceCategory = z.infer<typeof financeCategorySchema>;
export type FinanceRendererKey = (typeof financeRenderers)[number];
export function financeText(value: z.infer<typeof localized>, locale: string) {
  return value[locale as keyof typeof value] ?? value["en-IN"];
}
