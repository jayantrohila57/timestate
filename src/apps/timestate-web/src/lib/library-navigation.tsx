import { useRouterState } from "@tanstack/react-router";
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
import { useTranslations } from "use-intl";

import {
  ShellNavDisclosure,
  ShellNavGroup,
  ShellNavIcon,
  useNavAccordion,
  useSettingsDialog,
  useShellKit,
} from "@timestate/feature-shell-kit";
import {
  CommittedNavLink,
  committedRoutePathname,
  LocalizedRouteIndicators,
  useRoutePresentation,
  useRoutePresentationList,
} from "@timestate/feature-url-registry";
import {
  helpSupportDialog,
  isRoutePath,
  matchUrlRoute,
  routeHref,
  routeIdOf,
  urlNavigation,
  urlNavigationGroups,
} from "@timestate/packages-config/url-registry";
import { Button } from "@timestate/packages-ui/components/button";

import { accountRouteIcons } from "@/lib/account-section";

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

type FinanceDomain = (typeof urlNavigation.web.finance)[number];
const sectionIcons = { ...webRouteIcons, ...accountRouteIcons };

function FinanceNavigationGroup({ locale }: { locale: string }) {
  return <DomainNavigationGroup locale={locale} domains={urlNavigation.web.finance} />;
}

function DomainNavigationGroup({
  locale,
  domains,
}: {
  locale: string;
  domains: readonly FinanceDomain[];
}) {
  const pathname = useRouterState({ select: committedRoutePathname });
  const active = domains.find(({ children }) =>
    children.some((route) => isRoutePath(pathname, routeHref(route, { locale }), true)),
  )?.parent.path;
  const { preview, toggle } = useNavAccordion(active);

  return (
    <>
      {domains.map((domain) => {
        const path = domain.parent.path;
        return (
          <FinanceNavigation
            key={path}
            domain={domain}
            locale={locale}
            open={path === active || path === preview}
            pinned={path === active}
            onToggle={() => toggle(path)}
          />
        );
      })}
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
  const t = useTranslations();
  const { parent, children } = domain;
  const view = useRoutePresentation(routeIdOf("web", parent), "sidebar");
  const childViews = useRoutePresentationList(
    children.map((route) => routeIdOf("web", route)),
    "sidebar",
  );

  return (
    <ShellNavDisclosure
      label={t(view.labelKey)}
      icon={sectionIcons[parent.icon]}
      indicators={<LocalizedRouteIndicators presentation={view} />}
      open={open}
      pinned={pinned}
      onToggle={onToggle}
    >
      {children.map((route, index) => {
        const presentation = childViews[index];
        return (
          <CommittedNavLink
            key={route.path}
            to={route.path}
            activePath={routeHref(route, { locale })}
            title={t(presentation?.labelKey ?? route.labelKey)}
            params={{ locale }}
            onClick={closeMobile}
          >
            <ShellNavIcon icon={sectionIcons[route.icon]} />
            <span className="shell-nav-label">{t(presentation?.labelKey ?? route.labelKey)}</span>
            {presentation && <LocalizedRouteIndicators presentation={presentation} />}
          </CommittedNavLink>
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
          closeMobile();
          onOpenSettings();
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
          closeMobile();
          onOpenHelp();
        }}
      >
        <ShellNavIcon icon={sectionIcons[helpSupportDialog.icon]} />
        <span className="shell-nav-label">{t(helpSupportDialog.labelKey)}</span>
      </Button>
    </ShellNavGroup>
  );
}

export function useLibraryRouteTitle(pathname: string) {
  const t = useTranslations();
  const id = matchUrlRoute("web", pathname)?.id ?? "web.library";
  const presentation = useRoutePresentation(id, "breadcrumb");
  return t(presentation.titleKey);
}
