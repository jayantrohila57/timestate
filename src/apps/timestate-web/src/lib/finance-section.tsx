import type { ComponentType } from "react";

import { useNavigate, useRouterState } from "@tanstack/react-router";
import { useTranslations } from "use-intl";

import { SectionTabs, ShellPageEmptyState } from "@timestate/feature-shell-kit";
import { committedRoutePathname } from "@timestate/feature-url-registry";
import { type FinanceRendererKey, financeText } from "@timestate/packages-config/url-registry";
import { Button } from "@timestate/packages-ui/components/button";
import { Spinner } from "@timestate/packages-ui/components/spinner";

import { financeHref, resolveFinancePage, useFinanceCatalog } from "@/lib/finance-catalog";
import { sectionIcons } from "@/lib/library-navigation";

/** Each approved child-page renderer may add a typed owner data loader when its business module exists.
 * Until then this registry deliberately shows empty, not invented balances or transactions. */
function CatalogEmpty({ label }: { label: string }) {
  const t = useTranslations("Web.emptyPage");
  return <ShellPageEmptyState title={t("title")} description={t("description", { page: label })} />;
}
const placeholder = (renderer: FinanceRendererKey): ComponentType<{ label: string }> =>
  function FinancePlaceholder(props) {
    return (
      <div data-finance-renderer={renderer} className="min-h-0 flex-1">
        <CatalogEmpty {...props} />
      </div>
    );
  };
export const financePageRegistry = {
  generic: placeholder("generic"),
  "bank-accounts": placeholder("bank-accounts"),
  deposits: placeholder("deposits"),
  "credit-borrowing": placeholder("credit-borrowing"),
  retirement: placeholder("retirement"),
  investments: placeholder("investments"),
  insurance: placeholder("insurance"),
  payments: placeholder("payments"),
} satisfies Record<FinanceRendererKey, ComponentType<{ label: string }>>;

export function FinanceSection() {
  const t = useTranslations();
  const pathname = useRouterState({ select: committedRoutePathname });
  const navigate = useNavigate();
  const query = useFinanceCatalog();
  if (query.isPending)
    return (
      <div role="status" className="grid min-h-36 place-items-center">
        <Spinner />
      </div>
    );
  if (query.isError)
    return (
      <div className="grid justify-items-center gap-3 p-6" role="alert">
        <CatalogEmpty label={t("Web.nav.financeGroup")} />
        <Button variant="outline" onClick={() => void query.refetch()}>
          {t("AuthSections.aiRetry")}
        </Button>
      </div>
    );
  const page = resolveFinancePage(pathname, query.data.domains);
  if (!page) return <CatalogEmpty label={t("Web.nav.financeGroup")} />;
  const { locale, domain, category } = page;
  const node = category ?? domain;
  const Renderer = financePageRegistry[node.rendererKey];
  const items = domain.categories.map((c) => ({
    value: c.id,
    label: financeText(c.label, locale),
    href: financeHref(locale, domain, c),
    icon: sectionIcons[c.icon],
  }));
  return (
    <SectionTabs
      sectionPath={financeHref(locale, domain)}
      sectionMembers={items.map((i) => ({ path: i.href, exact: true }))}
      label={financeText(domain.label, locale)}
      title={financeText(node.label, locale)}
      description={financeText(node.description, locale)}
      icon={sectionIcons[node.icon]}
      items={items}
      active={category?.id ?? ""}
      onNavigate={(href) => void navigate({ href })}
    >
      <Renderer label={financeText(node.label, locale)} />
    </SectionTabs>
  );
}
