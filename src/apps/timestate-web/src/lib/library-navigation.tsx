import { Link, useRouterState } from "@tanstack/react-router";
import {
  ActivityIcon,
  ArrowLeftRightIcon,
  BanknoteIcon,
  Building2Icon,
  CalendarClockIcon,
  CarIcon,
  ChartCandlestickIcon,
  ChartLineIcon,
  ChartNoAxesCombinedIcon,
  ChartPieIcon,
  CoinsIcon,
  CreditCardIcon,
  DatabaseIcon,
  HeartPulseIcon,
  HistoryIcon,
  HouseIcon,
  LandmarkIcon,
  LayoutDashboardIcon,
  LibraryIcon,
  LockKeyholeIcon,
  LuggageIcon,
  PiggyBankIcon,
  Settings2Icon,
  ShieldCheckIcon,
  SmartphoneIcon,
  Trash2Icon,
  WalletCardsIcon,
  WalletIcon,
} from "lucide-react";
import { useEffect } from "react";
import { useTranslations } from "use-intl";

import {
  ShellNavDisclosure,
  ShellNavGroup,
  ShellNavIcon,
  useNavAccordion,
  useSettingsDialog,
  useShellKit,
  useUiActionBindings,
} from "@timestate/feature-shell-kit";
import {
  CommittedNavLink,
  committedRoutePathname,
  LocalizedRouteIndicators,
  useRoutePresentation,
  useRoutePresentationList,
} from "@timestate/feature-url-registry";
import {
  type FinanceDomain,
  financeText,
  helpSupportDialog,
  routeHref,
  routeIdOf,
  urlNavigation,
  urlNavigationGroups,
} from "@timestate/packages-config/url-registry";
import { Button } from "@timestate/packages-ui/components/button";

import { accountRouteIcons } from "@/lib/account-section";
import { financeHref, resolveFinancePage, useFinanceCatalog } from "@/lib/finance-catalog";
import { useCurrentPagePresentation } from "@/lib/page-presentation";

export const webRouteIcons = {
  "layout-dashboard": LayoutDashboardIcon,
  library: LibraryIcon,
  landmark: LandmarkIcon,
  "arrow-left-right": ArrowLeftRightIcon,
  banknote: BanknoteIcon,
  "building-2": Building2Icon,
  "calendar-clock": CalendarClockIcon,
  car: CarIcon,
  "chart-candlestick": ChartCandlestickIcon,
  "chart-line": ChartLineIcon,
  "chart-no-axes-combined": ChartNoAxesCombinedIcon,
  "chart-pie": ChartPieIcon,
  coins: CoinsIcon,
  "credit-card": CreditCardIcon,
  "heart-pulse": HeartPulseIcon,
  house: HouseIcon,
  "lock-keyhole": LockKeyholeIcon,
  luggage: LuggageIcon,
  "piggy-bank": PiggyBankIcon,
  "shield-check": ShieldCheckIcon,
  smartphone: SmartphoneIcon,
  wallet: WalletIcon,
  "wallet-cards": WalletCardsIcon,

  history: HistoryIcon,
  activity: ActivityIcon,
  trash: Trash2Icon,
  database: DatabaseIcon,
  settings: Settings2Icon,
} as const;

export function LibraryNavigation({ locale }: { locale: string }) {
  const { closeMobile } = useShellKit();
  const t = useTranslations();
  const [overview] = urlNavigation.web.main;
  const [library] = urlNavigation.web.resources;
  const overviewView = useRoutePresentation("web.overview", "sidebar");
  const libraryView = useRoutePresentation("web.library", "sidebar");
  const childViews = useRoutePresentationList(
    urlNavigation.web.libraryChildren.map((route) => routeIdOf("web", route)),
    "sidebar",
  );
  return (
    <>
      <ShellNavGroup label={t(urlNavigationGroups["web.main"].labelKey)}>
        <CommittedNavLink
          to={overview.path}
          activePath={routeHref(overview, { locale })}
          title={t(overviewView.labelKey)}
          params={{ locale }}
          onClick={closeMobile}
        >
          <ShellNavIcon icon={webRouteIcons[overview.icon]} />
          <span className="shell-nav-label">{t(overviewView.labelKey)}</span>
          <LocalizedRouteIndicators presentation={overviewView} />
        </CommittedNavLink>
      </ShellNavGroup>
      <ShellNavGroup label={t(urlNavigationGroups["web.finance"].labelKey)}>
        <FinanceNavigationGroup locale={locale} />
      </ShellNavGroup>
      <MastersNavigation locale={locale} />
      <ShellNavGroup label={t(urlNavigationGroups["web.resources"].labelKey)}>
        <CommittedNavLink
          to={library.path}
          activePath={routeHref(library, { locale })}
          title={t(libraryView.labelKey)}
          params={{ locale }}
          onClick={closeMobile}
        >
          <ShellNavIcon icon={webRouteIcons[library.icon]} />
          <span className="shell-nav-label">{t(libraryView.labelKey)}</span>
          <LocalizedRouteIndicators presentation={libraryView} />
        </CommittedNavLink>
        {urlNavigation.web.libraryChildren.map((route, index) => {
          const view = childViews[index];
          return (
            <CommittedNavLink
              key={route.path}
              to={route.path}
              activePath={routeHref(route, { locale })}
              title={t(view?.labelKey ?? route.labelKey)}
              params={{ locale }}
              search={{}}
              includeChildren
              onClick={closeMobile}
            >
              <ShellNavIcon icon={sectionIcons[route.icon]} />
              <span className="shell-nav-label">{t(view?.labelKey ?? route.labelKey)}</span>
              {view && <LocalizedRouteIndicators presentation={view} />}
            </CommittedNavLink>
          );
        })}
      </ShellNavGroup>
    </>
  );
}

function MastersNavigation({ locale }: { locale: string }) {
  const { closeMobile } = useShellKit();
  const t = useTranslations();
  const views = useRoutePresentationList(
    urlNavigation.web.masters.map((route) => routeIdOf("web", route)),
    "sidebar",
  );

  return (
    <ShellNavGroup label={t(urlNavigationGroups["web.masters"].labelKey)}>
      {urlNavigation.web.masters.map((route, index) => {
        const view = views[index];
        return (
          <CommittedNavLink
            key={route.path}
            to={route.path}
            activePath={routeHref(route, { locale })}
            params={{ locale }}
            title={t(view?.labelKey ?? route.labelKey)}
            onClick={closeMobile}
          >
            <ShellNavIcon icon={sectionIcons[route.icon]} />
            <span className="shell-nav-label">{t(view?.labelKey ?? route.labelKey)}</span>
            {view && <LocalizedRouteIndicators presentation={view} />}
          </CommittedNavLink>
        );
      })}
    </ShellNavGroup>
  );
}

export const sectionIcons = { ...webRouteIcons, ...accountRouteIcons };

function FinanceNavigationGroup({ locale }: { locale: string }) {
  const query = useFinanceCatalog();
  const domains = query.data?.domains ?? [];
  const pathname = useRouterState({ select: committedRoutePathname });
  const active = resolveFinancePage(pathname, domains)?.domain.id;
  const { preview, toggle } = useNavAccordion(active);
  return (
    <>
      {domains.map((domain) => (
        <FinanceNavigation
          key={domain.id}
          domain={domain}
          locale={locale}
          open={active === domain.id || preview === domain.id}
          pinned={active === domain.id}
          onToggle={() => toggle(domain.id)}
        />
      ))}
    </>
  );
}
function FinanceNavigation({
  domain,
  locale,
  open,
  pinned,
  onToggle,
}: {
  domain: FinanceDomain;
  locale: string;
  open: boolean;
  pinned: boolean;
  onToggle: () => void;
}) {
  const { closeMobile } = useShellKit();
  const pathname = useRouterState({ select: committedRoutePathname });
  const active = resolveFinancePage(pathname, [domain])?.category?.id;
  return (
    <ShellNavDisclosure
      label={financeText(domain.label, locale)}
      icon={sectionIcons[domain.icon]}
      open={open}
      pinned={pinned}
      onToggle={onToggle}
    >
      {domain.categories.map((category) => {
        const href = financeHref(locale, domain, category);
        return (
          <Link
            key={category.id}
            to={href}
            title={financeText(category.label, locale)}
            aria-current={active === category.id ? "page" : undefined}
            data-status={active === category.id ? "active" : undefined}
            onClick={closeMobile}
          >
            <ShellNavIcon icon={sectionIcons[category.icon]} />
            <span className="shell-nav-label">{financeText(category.label, locale)}</span>
          </Link>
        );
      })}
    </ShellNavDisclosure>
  );
}

export function LibraryFooterNavigation() {
  const settingsOpen = useSettingsDialog((state) => state.dialog === "settings");
  const helpOpen = useSettingsDialog((state) => state.dialog === "help");
  const onOpenHelp = useSettingsDialog((state) => state.openHelp);
  const onOpenSettings = useSettingsDialog((state) => state.openSettings);
  const { closeMobile } = useShellKit();
  const t = useTranslations();
  const invoke = useUiActionBindings([
    {
      id: "ui.settings.open",
      label: t("Web.nav.settings"),
      scope: "global",
      exposure: "searchable",
      run: () => {
        closeMobile();
        onOpenSettings();
      },
    },
    {
      id: "ui.help.open",
      label: t(helpSupportDialog.labelKey),
      scope: "global",
      exposure: "searchable",
      run: () => {
        closeMobile();
        onOpenHelp();
      },
    },
  ]);
  return (
    <ShellNavGroup label={t(urlNavigationGroups["web.legalSettings"].labelKey)} collapsible={false}>
      <Button
        type="button"
        variant="ghost"
        className="shell-nav-disclosure"
        title={t("Web.nav.settings")}
        aria-label={t("Web.nav.settings")}
        aria-haspopup="dialog"
        aria-expanded={settingsOpen}
        data-active-child={settingsOpen ? "true" : undefined}
        onClick={() => {
          void invoke("ui.settings.open").catch(() => undefined);
        }}
      >
        <ShellNavIcon icon={webRouteIcons.settings} />
        <span className="shell-nav-label">{t("Web.nav.settings")}</span>
      </Button>
      <Button
        type="button"
        variant="ghost"
        className="shell-nav-disclosure"
        title={t(helpSupportDialog.labelKey)}
        aria-label={t(helpSupportDialog.labelKey)}
        aria-haspopup="dialog"
        aria-expanded={helpOpen}
        data-active-child={helpOpen ? "true" : undefined}
        onClick={() => {
          void invoke("ui.help.open").catch(() => undefined);
        }}
      >
        <ShellNavIcon icon={sectionIcons[helpSupportDialog.icon]} />
        <span className="shell-nav-label">{t(helpSupportDialog.labelKey)}</span>
      </Button>
    </ShellNavGroup>
  );
}

export function useLibraryRouteTitle(pathname: string, catalogTitle?: string) {
  const t = useTranslations();
  const { title: staticTitle } = useCurrentPagePresentation(pathname, "web.library");
  const title = catalogTitle ?? staticTitle;
  const brand = t("Common.appName");
  useEffect(() => {
    document.title = title === brand ? brand : `${title} · ${brand}`;
    return () => {
      document.title = brand;
    };
  }, [brand, title]);
  return title;
}
