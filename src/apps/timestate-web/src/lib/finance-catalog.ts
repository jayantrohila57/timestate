import type { SupportedLocale } from "@timestate/feature-intl";

import { useQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { z } from "zod";

import { defineQueryProcedure } from "@timestate/feature-query-kit";
import {
  type FinanceCategory,
  type FinanceDomain,
  financeCatalogSchema,
  urlNavigation,
} from "@timestate/packages-config/url-registry";
import { rpcProcedureInput } from "@timestate/packages-errors";

import { authScope } from "@/lib/auth-scope";

const route = getRouteApi("/$locale/_authenticated");
const input = rpcProcedureInput({ body: z.strictObject({}) });
const catalog = defineQueryProcedure("finance", "finance/catalog", input, financeCatalogSchema);
export function useFinanceCatalog() {
  const { locale } = route.useParams();
  const { session } = route.useRouteContext();
  return useQuery(
    catalog.query(
      authScope(locale as SupportedLocale, session.id),
      { query: {}, params: {}, body: {} },
      { staleTime: 300_000 },
    ),
  );
}
export function financeHref(locale: string, domain: FinanceDomain, category?: FinanceCategory) {
  const legacy = urlNavigation.web.finance.find(
    (item) => item.parent.path === `/$locale/${domain.slug}`,
  );
  if (
    legacy &&
    (!category ||
      legacy.children.some((item) => item.path === `/$locale/${domain.slug}/${category.slug}`))
  )
    return `/${locale}/${domain.slug}${category ? `/${category.slug}` : ""}`;
  return `/${locale}/finance/${domain.slug}${category ? `/${category.slug}` : ""}`;
}
export function resolveFinancePage(pathname: string, domains: readonly FinanceDomain[]) {
  const [, locale, ...segments] = pathname.replace(/\/+$/, "").split("/");
  const parts = segments[0] === "finance" ? segments.slice(1) : segments;
  if (!locale || parts.length < 1 || parts.length > 2) return null;
  const domain = domains.find((d) => d.slug === parts[0]);
  if (!domain) return null;
  const category =
    parts.length === 2 ? domain.categories.find((c) => c.slug === parts[1]) : undefined;
  if (parts.length === 2 && !category) return null;
  return { locale, domain, category };
}
