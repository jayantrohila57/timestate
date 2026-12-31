import { boolean, integer, jsonb, pgTable, text, uniqueIndex } from "drizzle-orm/pg-core";

type Localized = Record<"en-IN" | "en-US" | "hi-IN" | "ur-IN", string>;
const node = () => ({
  id: text("id").primaryKey(),
  slug: text("slug").notNull(),
  label: jsonb("label").$type<Localized>().notNull(),
  description: jsonb("description").$type<Localized>().notNull(),
  icon: text("icon").notNull(),
  rendererKey: text("renderer_key").notNull(),
  sortOrder: integer("sort_order").notNull(),
  enabled: boolean("enabled").notNull().default(true),
});
export const financialDomain = pgTable("financial_domain", node(), (t) => [
  uniqueIndex("financial_domain_slug_unique").on(t.slug),
]);
export const financialCategory = pgTable(
  "financial_category",
  {
    ...node(),
    domainId: text("domain_id")
      .notNull()
      .references(() => financialDomain.id),
  },
  (t) => [uniqueIndex("financial_category_domain_slug_unique").on(t.domainId, t.slug)],
);
