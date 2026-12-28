/**
 * Browser-safe, domain-neutral URL registry. Framework file-route IDs remain literals.
 * Route IDs are app + descriptor key; labels are message keys and icons are tokens only.
 */
import { z } from "zod";

export const urlLocales = ["en-IN", "en-US", "ur-IN", "hi-IN"] as const;
export type UrlLocale = (typeof urlLocales)[number];
export type UrlApp = "web";
export type RouteAccess = "public" | "session" | "admin";
export type RouteIcon =
  | "layout-dashboard"
  | "landmark"
  | "building-2"
  | "arrow-left-right"
  | "banknote"
  | "calendar-clock"
  | "car"
  | "chart-candlestick"
  | "chart-line"
  | "chart-no-axes-combined"
  | "chart-pie"
  | "coins"
  | "credit-card"
  | "heart-pulse"
  | "house"
  | "lock-keyhole"
  | "luggage"
  | "piggy-bank"
  | "shield-check"
  | "smartphone"
  | "wallet"
  | "wallet-cards"
  | "library"
  | "history"
  | "activity"
  | "trash"
  | "database"
  | "settings"
  | "log-in"
  | "user-plus"
  | "user-circle"
  | "bell"
  | "users"
  | "user"
  | "shield"
  | "clipboard-list";
export type RouteCountSource =
  | "library.files.total"
  | "library.uploads.total"
  | "auth.notifications.unread"
  | "auth.activity.total";
export type RouteCountPlacement = "sidebar" | "tab" | "breadcrumb" | "search";
export type RouteCountSnapshot = Readonly<Partial<Record<RouteCountSource, number | undefined>>>;
export type RouteCountCapability = {
  source: RouteCountSource;
  placements: readonly RouteCountPlacement[];
  labelKey: string;
};

export type RouteBadgeTone = "neutral" | "info" | "success" | "warning" | "danger";
export type RouteBadgeVariant = "subtle" | "outline" | "solid";
export type RouteBadge = {
  labelKey: string;
  tone: RouteBadgeTone;
  variant?: RouteBadgeVariant;
  placements?: readonly RouteCountPlacement[];
};

export type RouteDefinition = {
  path: string;
  labelKey: string;
  /** Optional breadcrumb label when this destination is an ancestor, not the current page. */
  ancestorLabelKey?: string;
  titleKey: string;
  descriptionKey?: string;
  icon?: RouteIcon;
  parent?: string;
  access: RouteAccess;
  roles?: readonly string[];
  group?: string;
  order?: number;
  sidebar?: boolean;
  sidebarDisclosure?: boolean;
  tab?: boolean;
  searchable: boolean;
  searchAliases?: readonly string[];
  count?: RouteCountCapability;
  badge?: RouteBadge;
};

export const urlRegistry = {
  web: {
    root: {
      path: "/",
      labelKey: "Common.appName",
      titleKey: "Common.appName",
      access: "public",
      searchable: false,
    },
    localeRoot: {
      path: "/$locale",
      labelKey: "Common.appName",
      titleKey: "Common.appName",
      access: "public",
      searchable: false,
    },
    overview: {
      path: "/$locale/overview",
      labelKey: "Web.nav.overview",
      titleKey: "Web.sections.overviewTitle",
      access: "session",
      descriptionKey: "Web.sections.overviewDescription",
      icon: "layout-dashboard",
      group: "web.main",
      order: 0,
      sidebar: true,
      searchAliases: ["home", "dashboard"],
      searchable: true,
    },
    banking: {
      path: "/$locale/banking",
      labelKey: "Web.finance.banking.title",
      titleKey: "Web.finance.banking.title",
      descriptionKey: "Web.finance.banking.description",
      access: "session",
      icon: "landmark",
      group: "web.finance",
      order: 0,
      sidebar: true,
      sidebarDisclosure: true,
      searchable: false,
    },
    bankAccounts: {
      path: "/$locale/banking/bank-accounts",
      labelKey: "Web.finance.bankAccounts.title",
      titleKey: "Web.finance.bankAccounts.title",
      descriptionKey: "Web.finance.bankAccounts.description",
      access: "session",
      icon: "wallet",
      parent: "web.banking",
      group: "web.finance",
      order: 0,
      sidebar: true,
      searchable: true,
    },
    deposits: {
      path: "/$locale/banking/deposits",
      labelKey: "Web.finance.deposits.title",
      titleKey: "Web.finance.deposits.title",
      descriptionKey: "Web.finance.deposits.description",
      access: "session",
      icon: "piggy-bank",
      parent: "web.banking",
      group: "web.finance",
      order: 1,
      sidebar: true,
      searchable: true,
    },
    creditBorrowing: {
      path: "/$locale/credit-borrowing",
      labelKey: "Web.finance.creditBorrowing.title",
      titleKey: "Web.finance.creditBorrowing.title",
      descriptionKey: "Web.finance.creditBorrowing.description",
      access: "session",
      icon: "credit-card",
      group: "web.finance",
      order: 1,
      sidebar: true,
      sidebarDisclosure: true,
      searchable: false,
    },
    creditCards: {
      path: "/$locale/credit-borrowing/credit-cards",
      labelKey: "Web.finance.creditCards.title",
      titleKey: "Web.finance.creditCards.title",
      descriptionKey: "Web.finance.creditCards.description",
      access: "session",
      icon: "credit-card",
      parent: "web.creditBorrowing",
      group: "web.finance",
      order: 0,
      sidebar: true,
      searchable: true,
    },
    securedLoans: {
      path: "/$locale/credit-borrowing/secured-loans",
      labelKey: "Web.finance.securedLoans.title",
      titleKey: "Web.finance.securedLoans.title",
      descriptionKey: "Web.finance.securedLoans.description",
      access: "session",
      icon: "lock-keyhole",
      parent: "web.creditBorrowing",
      group: "web.finance",
      order: 1,
      sidebar: true,
      searchable: true,
    },
    unsecuredLoans: {
      path: "/$locale/credit-borrowing/unsecured-loans",
      labelKey: "Web.finance.unsecuredLoans.title",
      titleKey: "Web.finance.unsecuredLoans.title",
      descriptionKey: "Web.finance.unsecuredLoans.description",
      access: "session",
      icon: "wallet",
      parent: "web.creditBorrowing",
      group: "web.finance",
      order: 2,
      sidebar: true,
      searchable: true,
    },
    creditLines: {
      path: "/$locale/credit-borrowing/credit-lines",
      labelKey: "Web.finance.creditLines.title",
      titleKey: "Web.finance.creditLines.title",
      descriptionKey: "Web.finance.creditLines.description",
      access: "session",
      icon: "chart-no-axes-combined",
      parent: "web.creditBorrowing",
      group: "web.finance",
      order: 3,
      sidebar: true,
      searchable: true,
    },
    bnpl: {
      path: "/$locale/credit-borrowing/bnpl",
      labelKey: "Web.finance.bnpl.title",
      titleKey: "Web.finance.bnpl.title",
      descriptionKey: "Web.finance.bnpl.description",
      access: "session",
      icon: "calendar-clock",
      parent: "web.creditBorrowing",
      group: "web.finance",
      order: 4,
      sidebar: true,
      searchable: true,
    },
    retirement: {
      path: "/$locale/retirement",
      labelKey: "Web.finance.retirement.title",
      titleKey: "Web.finance.retirement.title",
      descriptionKey: "Web.finance.retirement.description",
      access: "session",
      icon: "piggy-bank",
      group: "web.finance",
      order: 2,
      sidebar: true,
      sidebarDisclosure: true,
      searchable: false,
    },
    providentFunds: {
      path: "/$locale/retirement/provident-funds",
      labelKey: "Web.finance.providentFunds.title",
      titleKey: "Web.finance.providentFunds.title",
      descriptionKey: "Web.finance.providentFunds.description",
      access: "session",
      icon: "wallet",
      parent: "web.retirement",
      group: "web.finance",
      order: 0,
      sidebar: true,
      searchable: true,
    },
    pensionSchemes: {
      path: "/$locale/retirement/pension-schemes",
      labelKey: "Web.finance.pensionSchemes.title",
      titleKey: "Web.finance.pensionSchemes.title",
      descriptionKey: "Web.finance.pensionSchemes.description",
      access: "session",
      icon: "calendar-clock",
      parent: "web.retirement",
      group: "web.finance",
      order: 1,
      sidebar: true,
      searchable: true,
    },
    investments: {
      path: "/$locale/investments",
      labelKey: "Web.finance.investments.title",
      titleKey: "Web.finance.investments.title",
      descriptionKey: "Web.finance.investments.description",
      access: "session",
      icon: "chart-no-axes-combined",
      group: "web.finance",
      order: 3,
      sidebar: true,
      sidebarDisclosure: true,
      searchable: false,
    },
    equity: {
      path: "/$locale/investments/equity",
      labelKey: "Web.finance.equity.title",
      titleKey: "Web.finance.equity.title",
      descriptionKey: "Web.finance.equity.description",
      access: "session",
      icon: "chart-line",
      parent: "web.investments",
      group: "web.finance",
      order: 0,
      sidebar: true,
      searchable: true,
    },
    mutualFunds: {
      path: "/$locale/investments/mutual-funds",
      labelKey: "Web.finance.mutualFunds.title",
      titleKey: "Web.finance.mutualFunds.title",
      descriptionKey: "Web.finance.mutualFunds.description",
      access: "session",
      icon: "chart-pie",
      parent: "web.investments",
      group: "web.finance",
      order: 1,
      sidebar: true,
      searchable: true,
    },
    trading: {
      path: "/$locale/investments/trading",
      labelKey: "Web.finance.trading.title",
      titleKey: "Web.finance.trading.title",
      descriptionKey: "Web.finance.trading.description",
      access: "session",
      icon: "chart-candlestick",
      parent: "web.investments",
      group: "web.finance",
      order: 2,
      sidebar: true,
      searchable: true,
    },
    fixedIncome: {
      path: "/$locale/investments/fixed-income",
      labelKey: "Web.finance.fixedIncome.title",
      titleKey: "Web.finance.fixedIncome.title",
      descriptionKey: "Web.finance.fixedIncome.description",
      access: "session",
      icon: "banknote",
      parent: "web.investments",
      group: "web.finance",
      order: 3,
      sidebar: true,
      searchable: true,
    },
    governmentSavings: {
      path: "/$locale/investments/government-savings",
      labelKey: "Web.finance.governmentSavings.title",
      titleKey: "Web.finance.governmentSavings.title",
      descriptionKey: "Web.finance.governmentSavings.description",
      access: "session",
      icon: "landmark",
      parent: "web.investments",
      group: "web.finance",
      order: 4,
      sidebar: true,
      searchable: true,
    },
    goldCommodities: {
      path: "/$locale/investments/gold-commodities",
      labelKey: "Web.finance.goldCommodities.title",
      titleKey: "Web.finance.goldCommodities.title",
      descriptionKey: "Web.finance.goldCommodities.description",
      access: "session",
      icon: "coins",
      parent: "web.investments",
      group: "web.finance",
      order: 5,
      sidebar: true,
      searchable: true,
    },
    realEstate: {
      path: "/$locale/investments/real-estate",
      labelKey: "Web.finance.realEstate.title",
      titleKey: "Web.finance.realEstate.title",
      descriptionKey: "Web.finance.realEstate.description",
      access: "session",
      icon: "house",
      parent: "web.investments",
      group: "web.finance",
      order: 6,
      sidebar: true,
      searchable: true,
    },
    insurance: {
      path: "/$locale/insurance",
      labelKey: "Web.finance.insurance.title",
      titleKey: "Web.finance.insurance.title",
      descriptionKey: "Web.finance.insurance.description",
      access: "session",
      icon: "shield-check",
      group: "web.finance",
      order: 4,
      sidebar: true,
      sidebarDisclosure: true,
      searchable: false,
    },
    healthInsurance: {
      path: "/$locale/insurance/health-insurance",
      labelKey: "Web.finance.healthInsurance.title",
      titleKey: "Web.finance.healthInsurance.title",
      descriptionKey: "Web.finance.healthInsurance.description",
      access: "session",
      icon: "heart-pulse",
      parent: "web.insurance",
      group: "web.finance",
      order: 0,
      sidebar: true,
      searchable: true,
    },
    lifeInsurance: {
      path: "/$locale/insurance/life-insurance",
      labelKey: "Web.finance.lifeInsurance.title",
      titleKey: "Web.finance.lifeInsurance.title",
      descriptionKey: "Web.finance.lifeInsurance.description",
      access: "session",
      icon: "shield-check",
      parent: "web.insurance",
      group: "web.finance",
      order: 1,
      sidebar: true,
      searchable: true,
    },
    motorInsurance: {
      path: "/$locale/insurance/motor-insurance",
      labelKey: "Web.finance.motorInsurance.title",
      titleKey: "Web.finance.motorInsurance.title",
      descriptionKey: "Web.finance.motorInsurance.description",
      access: "session",
      icon: "car",
      parent: "web.insurance",
      group: "web.finance",
      order: 2,
      sidebar: true,
      searchable: true,
    },
    propertyTravelInsurance: {
      path: "/$locale/insurance/property-travel-insurance",
      labelKey: "Web.finance.propertyTravelInsurance.title",
      titleKey: "Web.finance.propertyTravelInsurance.title",
      descriptionKey: "Web.finance.propertyTravelInsurance.description",
      access: "session",
      icon: "luggage",
      parent: "web.insurance",
      group: "web.finance",
      order: 3,
      sidebar: true,
      searchable: true,
    },
    payments: {
      path: "/$locale/payments",
      labelKey: "Web.finance.payments.title",
      titleKey: "Web.finance.payments.title",
      descriptionKey: "Web.finance.payments.description",
      access: "session",
      icon: "wallet-cards",
      group: "web.finance",
      order: 5,
      sidebar: true,
      sidebarDisclosure: true,
      searchable: false,
    },
    digitalMoney: {
      path: "/$locale/payments/digital-money",
      labelKey: "Web.finance.digitalMoney.title",
      titleKey: "Web.finance.digitalMoney.title",
      descriptionKey: "Web.finance.digitalMoney.description",
      access: "session",
      icon: "smartphone",
      parent: "web.payments",
      group: "web.finance",
      order: 0,
      sidebar: true,
      searchable: true,
    },
    cash: {
      path: "/$locale/payments/cash",
      labelKey: "Web.finance.cash.title",
      titleKey: "Web.finance.cash.title",
      descriptionKey: "Web.finance.cash.description",
      access: "session",
      icon: "banknote",
      parent: "web.payments",
      group: "web.finance",
      order: 1,
      sidebar: true,
      searchable: true,
    },
    transfersMandates: {
      path: "/$locale/payments/transfers-mandates",
      labelKey: "Web.finance.transfersMandates.title",
      titleKey: "Web.finance.transfersMandates.title",
      descriptionKey: "Web.finance.transfersMandates.description",
      access: "session",
      icon: "arrow-left-right",
      parent: "web.payments",
      group: "web.finance",
      order: 2,
      sidebar: true,
      searchable: true,
    },
    masters: {
      path: "/$locale/masters",
      labelKey: "Web.nav.mastersGroup",
      titleKey: "Web.nav.mastersGroup",
      descriptionKey: "Web.sections.mastersDescription",
      access: "session",
      icon: "database",
      group: "web.masters",
      sidebarDisclosure: true,
      searchable: false,
    },
    institutions: {
      path: "/$locale/masters/institutions",
      labelKey: "Web.nav.institutions",
      titleKey: "Web.nav.institutions",
      descriptionKey: "Web.sections.mastersDescription",
      access: "session",
      icon: "building-2",
      parent: "web.masters",
      group: "web.masters",
      order: 0,
      sidebar: true,
      searchable: true,
    },
    library: {
      path: "/$locale/library",
      count: {
        source: "library.files.total",
        placements: ["sidebar", "tab", "breadcrumb", "search"],
        labelKey: "Shell.itemCount",
      },
      labelKey: "Web.nav.library",
      titleKey: "Web.sections.libraryTitle",
      access: "session",
      descriptionKey: "Web.sections.libraryDescription",
      icon: "library",
      group: "web.resources",
      order: 0,
      sidebar: true,
      tab: true,
      searchAliases: ["files", "folders", "documents", "file management"],
      searchable: true,
    },
    history: {
      path: "/$locale/library/history",
      count: {
        source: "library.uploads.total",
        placements: ["sidebar", "tab", "breadcrumb", "search"],
        labelKey: "Shell.itemCount",
      },
      labelKey: "Web.nav.history",
      titleKey: "Web.nav.history",
      access: "session",
      descriptionKey: "Web.pages.uploads.description",
      icon: "history",
      parent: "web.library",
      group: "web.library",
      order: 1,
      sidebar: true,
      tab: true,
      searchAliases: ["uploads", "upload history"],
      searchable: true,
    },
    historyDetail: {
      path: "/$locale/library/history/$uploadId",
      labelKey: "Web.pages.uploadDetail.title",
      titleKey: "Web.pages.uploadDetail.title",
      access: "session",
      descriptionKey: "Web.pages.uploadDetail.description",
      icon: "history",
      parent: "web.history",
      searchable: false,
    },
    activity: {
      path: "/$locale/library/activity",
      labelKey: "Web.nav.activity",
      titleKey: "Web.nav.activity",
      access: "session",
      descriptionKey: "Web.pages.activity.description",
      icon: "activity",
      parent: "web.library",
      group: "web.library",
      order: 2,
      sidebar: true,
      tab: true,
      searchAliases: ["events", "file activity"],
      searchable: true,
    },
    bin: {
      path: "/$locale/library/bin",
      labelKey: "Web.nav.bin",
      titleKey: "Web.nav.bin",
      access: "session",
      descriptionKey: "Web.pages.bin.description",
      icon: "trash",
      parent: "web.library",
      searchable: false,
    },
    storage: {
      path: "/$locale/library/storage",
      labelKey: "Web.nav.storage",
      titleKey: "Web.sections.storageTitle",
      access: "session",
      descriptionKey: "Web.sections.storageDescription",
      icon: "database",
      parent: "web.library",
      group: "web.library",
      order: 4,
      sidebar: true,
      tab: true,
      searchAliases: ["disk", "usage"],
      searchable: true,
    },
    settings: {
      path: "/$locale/settings",
      labelKey: "Web.nav.settings",
      titleKey: "Web.sections.appSettingsTitle",
      access: "session",
      descriptionKey: "Web.sections.appSettingsDescription",
      icon: "settings",
      group: "web.preferences",
      order: 0,
      sidebar: true,
      searchAliases: ["preferences"],
      searchable: true,
    },
    privacyData: {
      path: "/$locale/legal-privacy/privacy-data",
      labelKey: "AuthSections.privacyData",
      titleKey: "AuthSections.privacyData",
      descriptionKey: "AuthSections.privacyDataDescription",
      access: "session",
      icon: "shield",
      group: "web.legalPrivacy",
      order: 4,
      sidebar: true,
      sidebarDisclosure: true,
      searchable: false,
    },
    consents: {
      path: "/$locale/legal-privacy/privacy-data/consents",
      labelKey: "AuthSections.consents",
      titleKey: "AuthSections.consents",
      descriptionKey: "AuthSections.consentsDescription",
      access: "session",
      icon: "shield-check",
      parent: "web.privacyData",
      group: "web.legalPrivacy",
      order: 0,
      sidebar: true,
      tab: true,
      searchable: true,
    },
    legalAcceptance: {
      path: "/$locale/legal-privacy/privacy-data/legal-acceptance",
      labelKey: "AuthSections.legalAcceptance",
      titleKey: "AuthSections.legalAcceptance",
      descriptionKey: "AuthSections.legalAcceptanceDescription",
      access: "session",
      icon: "clipboard-list",
      parent: "web.privacyData",
      group: "web.legalPrivacy",
      order: 1,
      sidebar: true,
      tab: true,
      searchable: true,
    },
    dataExport: {
      path: "/$locale/legal-privacy/privacy-data/data-export",
      labelKey: "AuthSections.dataExport",
      titleKey: "AuthSections.dataExport",
      descriptionKey: "AuthSections.dataExportDescription",
      access: "session",
      icon: "database",
      parent: "web.privacyData",
      group: "web.legalPrivacy",
      order: 2,
      sidebar: true,
      tab: true,
      searchable: true,
    },
    accountDeletion: {
      path: "/$locale/legal-privacy/privacy-data/account-deletion",
      labelKey: "AuthSections.accountDeletion",
      titleKey: "AuthSections.accountDeletion",
      descriptionKey: "AuthSections.accountDeletionDescription",
      access: "session",
      icon: "trash",
      parent: "web.privacyData",
      group: "web.legalPrivacy",
      order: 3,
      sidebar: true,
      tab: true,
      searchable: true,
    },
    helpSupport: {
      path: "/$locale/legal-privacy/help-support",
      labelKey: "AuthSections.helpSupport",
      titleKey: "AuthSections.helpSupport",
      descriptionKey: "AuthSections.helpSupportDescription",
      access: "session",
      icon: "user-circle",
      group: "web.legalPrivacy",
      order: 5,
      sidebar: true,
      sidebarDisclosure: true,
      searchable: false,
    },
    supportOverview: {
      path: "/$locale/legal-privacy/help-support/overview",
      labelKey: "AuthSections.supportOverview",
      titleKey: "AuthSections.supportOverview",
      descriptionKey: "AuthSections.supportOverviewDescription",
      access: "session",
      icon: "clipboard-list",
      parent: "web.helpSupport",
      group: "web.legalPrivacy",
      order: 0,
      sidebar: true,
      tab: true,
      searchable: true,
    },
    supportTickets: {
      path: "/$locale/legal-privacy/help-support/support-tickets",
      labelKey: "AuthSections.supportTickets",
      titleKey: "AuthSections.supportTickets",
      descriptionKey: "AuthSections.supportTicketsDescription",
      access: "session",
      icon: "clipboard-list",
      parent: "web.helpSupport",
      group: "web.legalPrivacy",
      order: 1,
      sidebar: true,
      tab: true,
      searchable: true,
    },
    appearance: {
      path: "/$locale/settings/appearance",
      labelKey: "AuthSections.appearance",
      titleKey: "AuthSections.appearance",
      descriptionKey: "AuthSections.appearanceDescription",
      access: "session",
      icon: "settings",
      parent: "web.settings",
      group: "web.preferences",
      order: 2,
      tab: true,
      searchable: false,
    },
    theme: {
      path: "/$locale/settings/appearance/theme",
      labelKey: "AuthSections.theme",
      titleKey: "AuthSections.theme",
      descriptionKey: "AuthSections.themeDescription",
      access: "session",
      icon: "settings",
      parent: "web.appearance",
      group: "web.preferences",
      order: 0,
      tab: true,
      searchable: true,
    },
    density: {
      path: "/$locale/settings/appearance/density",
      labelKey: "AuthSections.density",
      titleKey: "AuthSections.density",
      descriptionKey: "AuthSections.densityDescription",
      access: "session",
      icon: "settings",
      parent: "web.appearance",
      group: "web.preferences",
      order: 1,
      tab: true,
      searchable: true,
    },
    sidebar: {
      path: "/$locale/settings/appearance/sidebar",
      labelKey: "AuthSections.sidebar",
      titleKey: "AuthSections.sidebar",
      descriptionKey: "AuthSections.sidebarDescription",
      access: "session",
      icon: "layout-dashboard",
      parent: "web.appearance",
      group: "web.preferences",
      order: 2,
      tab: true,
      searchable: true,
    },
    zoom: {
      path: "/$locale/settings/appearance/zoom",
      labelKey: "AuthSections.zoom",
      titleKey: "AuthSections.zoom",
      descriptionKey: "AuthSections.zoomDescription",
      access: "session",
      icon: "settings",
      parent: "web.appearance",
      group: "web.preferences",
      order: 3,
      tab: true,
      searchable: true,
    },
    languageRegion: {
      path: "/$locale/settings/language-region",
      labelKey: "AuthSections.languageRegion",
      titleKey: "AuthSections.languageRegion",
      descriptionKey: "AuthSections.languageRegionDescription",
      access: "session",
      icon: "calendar-clock",
      parent: "web.settings",
      group: "web.preferences",
      order: 3,
      tab: true,
      searchable: false,
    },
    language: {
      path: "/$locale/settings/language-region/language",
      labelKey: "AuthSections.language",
      titleKey: "AuthSections.language",
      descriptionKey: "AuthSections.languageDescription",
      access: "session",
      icon: "settings",
      parent: "web.languageRegion",
      group: "web.preferences",
      order: 0,
      tab: true,
      searchable: true,
    },
    region: {
      path: "/$locale/settings/language-region/region",
      labelKey: "AuthSections.region",
      titleKey: "AuthSections.region",
      descriptionKey: "AuthSections.regionDescription",
      access: "session",
      icon: "house",
      parent: "web.languageRegion",
      group: "web.preferences",
      order: 1,
      tab: true,
      searchable: true,
    },
    currency: {
      path: "/$locale/settings/language-region/currency",
      labelKey: "AuthSections.currency",
      titleKey: "AuthSections.currency",
      descriptionKey: "AuthSections.currencyDescription",
      access: "session",
      icon: "coins",
      parent: "web.languageRegion",
      group: "web.preferences",
      order: 2,
      tab: true,
      searchable: true,
    },
    dateTime: {
      path: "/$locale/settings/language-region/date-time",
      labelKey: "AuthSections.dateTime",
      titleKey: "AuthSections.dateTime",
      descriptionKey: "AuthSections.dateTimeDescription",
      access: "session",
      icon: "calendar-clock",
      parent: "web.languageRegion",
      group: "web.preferences",
      order: 3,
      tab: true,
      searchable: true,
    },
    numbers: {
      path: "/$locale/settings/language-region/numbers",
      labelKey: "AuthSections.numbers",
      titleKey: "AuthSections.numbers",
      descriptionKey: "AuthSections.numbersDescription",
      access: "session",
      icon: "chart-line",
      parent: "web.languageRegion",
      group: "web.preferences",
      order: 4,
      tab: true,
      searchable: true,
    },

    account: {
      path: "/$locale/account",
      labelKey: "AuthSections.overview",
      ancestorLabelKey: "Web.nav.account",
      titleKey: "AuthSections.overview",
      descriptionKey: "AuthSections.overviewDescription",
      access: "session",
      icon: "layout-dashboard",
      group: "web.personal",
      order: 0,
      sidebar: true,
      tab: true,
      searchable: true,
    },
    profile: {
      path: "/$locale/account/profile",
      labelKey: "AuthSections.profile",
      titleKey: "AuthSections.profile",
      descriptionKey: "AuthSections.profileDescription",
      access: "session",
      icon: "user-circle",
      parent: "web.account",
      group: "web.personal",
      order: 1,
      sidebar: true,
      tab: true,
      searchable: true,
    },
    accountActivity: {
      path: "/$locale/account/activity",
      count: {
        source: "auth.activity.total",
        placements: ["sidebar", "tab", "breadcrumb", "search"],
        labelKey: "Shell.itemCount",
      },
      labelKey: "Web.nav.activity",
      titleKey: "Web.nav.activity",
      access: "session",
      descriptionKey: "Web.pages.activity.description",
      icon: "activity",
      parent: "web.account",
      group: "web.personal",
      order: 2,
      sidebar: true,
      tab: true,
      searchAliases: ["personal activity", "events"],
      searchable: true,
    },
    accountActivityDetail: {
      path: "/$locale/account/activity/$activityId",
      labelKey: "Web.pages.activityDetail.title",
      titleKey: "Web.pages.activityDetail.title",
      access: "session",
      descriptionKey: "Web.pages.activityDetail.description",
      icon: "activity",
      parent: "web.accountActivity",
      searchable: false,
    },
    notifications: {
      path: "/$locale/account/notifications",
      count: {
        source: "auth.notifications.unread",
        placements: ["sidebar", "tab", "breadcrumb", "search"],
        labelKey: "Shell.unreadCount",
      },
      labelKey: "Web.nav.notifications",
      titleKey: "Web.nav.notifications",
      access: "session",
      descriptionKey: "Web.pages.notifications.description",
      icon: "bell",
      parent: "web.account",
      group: "web.personal",
      order: 3,
      sidebar: true,
      tab: true,
      searchAliases: ["inbox", "alerts"],
      searchable: true,
    },
    security: {
      path: "/$locale/account/security",
      labelKey: "AuthSections.security",
      titleKey: "AuthSections.security",
      descriptionKey: "AuthSections.securityDescription",
      access: "session",
      icon: "shield-check",
      parent: "web.account",
      group: "web.security",
      order: 1,
      sidebar: true,
      sidebarDisclosure: true,
      searchable: false,
    },
    sessions: {
      path: "/$locale/account/security/sessions",
      labelKey: "AuthSections.sessions",
      titleKey: "AuthSections.sessions",
      descriptionKey: "AuthSections.sessionsDescription",
      access: "session",
      icon: "smartphone",
      parent: "web.security",
      group: "web.security",
      order: 0,
      sidebar: true,
      tab: true,
      searchable: true,
    },
    password: {
      path: "/$locale/account/security/password",
      labelKey: "AuthSections.password",
      titleKey: "AuthSections.password",
      descriptionKey: "AuthSections.passwordDescription",
      access: "session",
      icon: "lock-keyhole",
      parent: "web.security",
      group: "web.security",
      order: 1,
      sidebar: true,
      tab: true,
      searchable: true,
    },
    connectedAccounts: {
      path: "/$locale/account/security/connected-accounts",
      labelKey: "AuthSections.connectedAccounts",
      titleKey: "AuthSections.connectedAccounts",
      descriptionKey: "AuthSections.connectedAccountsDescription",
      access: "session",
      icon: "user-circle",
      parent: "web.security",
      group: "web.security",
      order: 2,
      sidebar: true,
      tab: true,
      searchable: true,
    },
    deviceAuthorization: {
      path: "/$locale/account/security/device-authorization",
      labelKey: "AuthSections.deviceAuthorization",
      titleKey: "AuthSections.deviceAuthorization",
      descriptionKey: "AuthSections.deviceAuthorizationDescription",
      access: "session",
      icon: "smartphone",
      parent: "web.security",
      group: "web.security",
      order: 3,
      sidebar: true,
      tab: true,
      searchable: true,
    },
    permissions: {
      path: "/$locale/account/security/permissions",
      labelKey: "AuthSections.permissions",
      titleKey: "AuthSections.permissions",
      descriptionKey: "AuthSections.permissionsDescription",
      access: "session",
      icon: "shield",
      parent: "web.security",
      group: "web.security",
      order: 4,
      sidebar: true,
      tab: true,
      searchable: true,
    },

    signIn: {
      path: "/$locale/sign-in",
      labelKey: "Auth.signIn",
      titleKey: "Auth.signIn",
      access: "public",
      descriptionKey: "Auth.protectedRedirect",
      icon: "log-in",
      searchable: false,
    },
    signUp: {
      path: "/$locale/sign-up",
      labelKey: "Auth.signUp",
      titleKey: "Auth.signUp",
      access: "public",
      icon: "user-plus",
      searchable: false,
    },
  },
} as const satisfies Record<UrlApp, Record<string, RouteDefinition>>;

// Freeze definitions recursively as well as typing them readonly. Runtime presentation overlays
// can never mutate paths, access requirements, parent relationships or the canonical registry.
function freezeRouteMetadata(value: unknown): void {
  if (!value || typeof value !== "object" || Object.isFrozen(value)) return;
  for (const child of Object.values(value)) freezeRouteMetadata(child);
  Object.freeze(value);
}
freezeRouteMetadata(urlRegistry);

export type RouteId = { [A in UrlApp]: `${A}.${keyof (typeof urlRegistry)[A] & string}` }[UrlApp];
type PathParams<P extends string> = P extends `${string}$${infer Rest}`
  ? Rest extends `${infer Key}/${infer Tail}`
    ? { [K in Key]: string } & PathParams<`/${Tail}`>
    : { [K in Rest]: string }
  : Record<never, never>;
export type RouteHrefOptions = {
  search?: string | URLSearchParams | undefined;
  hash?: string | undefined;
};

export function normalizeUrlLocale(locale: string): UrlLocale {
  return urlLocales.find((item) => item === locale) ?? "en-IN";
}

export function routeHref<const P extends string>(
  route: { path: P },
  params: PathParams<P>,
  options: RouteHrefOptions = {},
): string {
  const values = params as Readonly<Record<string, string>>;
  const pathname = route.path.replace(/\$([A-Za-z][A-Za-z0-9]*)/g, (_, key: string) => {
    const value = values[key];
    if (key === "locale") return normalizeUrlLocale(value ?? "");
    if (
      !value ||
      value === "." ||
      value === ".." ||
      value.includes("/") ||
      value.includes("\\") ||
      Array.from(value).some((char) => char.charCodeAt(0) < 32 || char.charCodeAt(0) === 127)
    )
      throw new Error(`Invalid route parameter: ${key}`);
    return encodeURIComponent(value);
  });
  const search =
    typeof options.search === "string"
      ? options.search.replace(/^\?/, "")
      : options.search?.toString();
  const hash = options.hash?.replace(/^#/, "");
  if (search?.includes("#")) throw new Error("Route search cannot contain a fragment");
  return `${pathname}${search ? `?${search}` : ""}${hash ? `#${hash}` : ""}`;
}

export function isRoutePath(pathname: string, href: string, includeChildren = false): boolean {
  const current = pathname.replace(/\/+$/, "") || "/";
  const base = href.split(/[?#]/, 1)[0]?.replace(/\/+$/, "") || "/";
  return current === base || (includeChildren && base !== "/" && current.startsWith(`${base}/`));
}

/** Typed navigation projections reference the authoritative descriptors; no repeated paths or labels. */
export const urlNavigation = {
  web: {
    main: [urlRegistry.web.overview],
    finance: [
      {
        parent: urlRegistry.web.banking,
        children: [urlRegistry.web.bankAccounts, urlRegistry.web.deposits],
      },
      {
        parent: urlRegistry.web.creditBorrowing,
        children: [
          urlRegistry.web.creditCards,
          urlRegistry.web.securedLoans,
          urlRegistry.web.unsecuredLoans,
          urlRegistry.web.creditLines,
          urlRegistry.web.bnpl,
        ],
      },
      {
        parent: urlRegistry.web.retirement,
        children: [urlRegistry.web.providentFunds, urlRegistry.web.pensionSchemes],
      },
      {
        parent: urlRegistry.web.investments,
        children: [
          urlRegistry.web.equity,
          urlRegistry.web.mutualFunds,
          urlRegistry.web.trading,
          urlRegistry.web.fixedIncome,
          urlRegistry.web.governmentSavings,
          urlRegistry.web.goldCommodities,
          urlRegistry.web.realEstate,
        ],
      },
      {
        parent: urlRegistry.web.insurance,
        children: [
          urlRegistry.web.healthInsurance,
          urlRegistry.web.lifeInsurance,
          urlRegistry.web.motorInsurance,
          urlRegistry.web.propertyTravelInsurance,
        ],
      },
      {
        parent: urlRegistry.web.payments,
        children: [
          urlRegistry.web.digitalMoney,
          urlRegistry.web.cash,
          urlRegistry.web.transfersMandates,
        ],
      },
    ],
    masters: [urlRegistry.web.institutions],
    legalPrivacy: [
      {
        parent: urlRegistry.web.privacyData,
        children: [
          urlRegistry.web.consents,
          urlRegistry.web.legalAcceptance,
          urlRegistry.web.dataExport,
          urlRegistry.web.accountDeletion,
        ],
      },
      {
        parent: urlRegistry.web.helpSupport,
        children: [urlRegistry.web.supportOverview, urlRegistry.web.supportTickets],
      },
    ],
    resources: [urlRegistry.web.library],
    libraryChildren: [urlRegistry.web.history, urlRegistry.web.activity, urlRegistry.web.storage],
    libraryTabs: [
      urlRegistry.web.library,
      urlRegistry.web.history,
      urlRegistry.web.activity,
      urlRegistry.web.storage,
    ],
    preferences: [urlRegistry.web.settings],
    settingsSections: [
      {
        parent: urlRegistry.web.appearance,
        children: [
          urlRegistry.web.theme,
          urlRegistry.web.density,
          urlRegistry.web.sidebar,
          urlRegistry.web.zoom,
        ],
      },
      {
        parent: urlRegistry.web.languageRegion,
        children: [
          urlRegistry.web.language,
          urlRegistry.web.region,
          urlRegistry.web.currency,
          urlRegistry.web.dateTime,
          urlRegistry.web.numbers,
        ],
      },
    ],
    personal: [
      urlRegistry.web.account,
      urlRegistry.web.profile,
      urlRegistry.web.accountActivity,
      urlRegistry.web.notifications,
    ],
    accountSections: [
      {
        parent: urlRegistry.web.security,
        children: [
          urlRegistry.web.sessions,
          urlRegistry.web.password,
          urlRegistry.web.connectedAccounts,
          urlRegistry.web.deviceAuthorization,
          urlRegistry.web.permissions,
        ],
      },
    ],
  },
} as const;

export const urlNavigationGroups = {
  "web.main": { labelKey: "Web.nav.mainGroup", order: 0 },
  "web.finance": { labelKey: "Web.nav.financeGroup", order: 1 },
  "web.masters": { labelKey: "Web.nav.mastersGroup", order: 2 },
  "web.resources": { labelKey: "Web.nav.resourcesGroup", order: 3 },
  "web.library": { labelKey: "Web.sections.libraryTitle", order: 1 },
  "web.legalPrivacy": { labelKey: "Web.nav.legalPrivacyGroup", order: 5 },
  "web.preferences": { labelKey: "Web.nav.settingsGroup", order: 4 },
  "web.personal": { labelKey: "AuthSections.personal", order: 0 },
  "web.security": { labelKey: "AuthSections.security", order: 1 },
} as const;

/** Registered protected compatibility templates, not unrestricted path families. */
type ProtectedLegacyRoute = {
  path: string;
  target: RouteId;
  uuidParam?: string;
  excluded?: { param: string; value: string };
};

function legacyRoute(
  suffix: string,
  target: RouteId,
  options: Omit<ProtectedLegacyRoute, "path" | "target"> = {},
): ProtectedLegacyRoute {
  return { path: `/$locale${suffix}`, target, ...options };
}

const oldResourcePrefixes = ["", "/workspace", "/library", "/file-management"] as const;
const oldTaxonomyPrefixes = [
  ...oldResourcePrefixes,
  "/library/settings",
  "/file-management/settings",
] as const;

/** These paths mirror published Web/Auth compatibility redirect templates. Public sign-in
 * aliases and unknown catchall descendants are intentionally absent. */
export const legacyProtectedAliases: Readonly<Record<UrlApp, readonly ProtectedLegacyRoute[]>> = {
  web: [
    legacyRoute("/activity", "web.accountActivity"),
    legacyRoute("/activity/$activityId", "web.accountActivityDetail"),
    legacyRoute("/notifications", "web.notifications"),
    legacyRoute("/storage", "web.storage"),
    legacyRoute("/stats", "web.library"),
    legacyRoute("/workspace", "web.library"),
    legacyRoute("/library/settings", "web.library"),
    legacyRoute("/file-management", "web.library"),
    legacyRoute("/file-management/settings", "web.library"),
    ...urlNavigation.web.libraryChildren.map((route) => ({
      path: route.path.replace("/library/", "/file-management/"),
      target: routeIdOf("web", route),
    })),
    {
      path: urlRegistry.web.historyDetail.path.replace("/library/", "/file-management/"),
      target: "web.historyDetail" as const,
    },
    ...oldResourcePrefixes.flatMap((prefix) => [
      legacyRoute(`${prefix}/files`, "web.library"),
      legacyRoute(`${prefix}/files/create`, "web.library"),
      legacyRoute(`${prefix}/files/$fileId`, "web.library", { uuidParam: "fileId" }),
      ...["edit", "metadata", "category", "tags"].map((action) =>
        legacyRoute(`${prefix}/files/$fileId/${action}`, "web.library", { uuidParam: "fileId" }),
      ),
      legacyRoute(`${prefix}/folders`, "web.library"),
      legacyRoute(`${prefix}/folders/create`, "web.library"),
      legacyRoute(`${prefix}/folders/$folderId`, "web.library", { uuidParam: "folderId" }),
      legacyRoute(`${prefix}/folders/$folderId/edit`, "web.library", { uuidParam: "folderId" }),
      legacyRoute(`${prefix}/uploads`, "web.history"),
      legacyRoute(`${prefix}/uploads/$uploadId`, "web.historyDetail"),
    ]),
    ...oldTaxonomyPrefixes.flatMap((prefix) => [
      legacyRoute(`${prefix}/categories`, "web.library"),
      legacyRoute(`${prefix}/tags`, "web.library"),
      legacyRoute(`${prefix}/tags/create`, "web.library"),
      legacyRoute(`${prefix}/tags/$tagId`, "web.library", {
        excluded: { param: "tagId", value: "create" },
      }),
      legacyRoute(`${prefix}/tags/$tagId/edit`, "web.library", {
        excluded: { param: "tagId", value: "create" },
      }),
    ]),
  ],
};
freezeRouteMetadata(legacyProtectedAliases);

/** Absent count stays absent; a genuine zero is preserved. Host modules supply snapshots. */
export function resolveRouteCount(
  route: RouteDefinition,
  counts: RouteCountSnapshot,
  placement: RouteCountPlacement,
): number | undefined {
  const capability = route.count;
  if (!capability?.placements.includes(placement)) return undefined;
  const value = counts[capability.source];
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : undefined;
}

export function routeEntries(app: UrlApp): readonly { id: RouteId; route: RouteDefinition }[] {
  return Object.entries(urlRegistry[app]).map(([key, route]) => ({
    id: `${app}.${key}` as RouteId,
    route,
  }));
}

export function searchableRoutes(app: UrlApp, roles: readonly string[] = []) {
  return routeEntries(app).filter(
    ({ route }) =>
      route.searchable &&
      (route.access === "public" || roles.length > 0) &&
      (!route.roles || route.roles.some((role) => roles.includes(role))),
  );
}

export function findRouteEntry(id: RouteId) {
  const [app] = id.split(".") as [UrlApp];
  return routeEntries(app).find((entry) => entry.id === id);
}

function matchTemplateParams(
  path: string,
  parts: readonly string[],
): Record<string, string> | undefined {
  const template = path.replace(/\/+$/, "").split("/");
  if (template.length !== parts.length) return undefined;
  const params: Record<string, string> = {};
  for (let index = 0; index < template.length; index++) {
    const expected = template[index] ?? "";
    const actual = parts[index] ?? "";
    if (!expected.startsWith("$")) {
      if (expected !== actual) return undefined;
      continue;
    }
    if (!actual || (expected === "$locale" && !urlLocales.some((locale) => locale === actual)))
      return undefined;
    try {
      params[expected.slice(1)] = decodeURIComponent(actual);
    } catch {
      return undefined;
    }
  }
  return params;
}

export function matchUrlRoute(app: UrlApp, pathname: string) {
  const parts = pathname.replace(/\/+$/, "").split("/");
  for (const entry of routeEntries(app)) {
    const params = matchTemplateParams(entry.route.path, parts);
    if (!params) continue;
    try {
      routeHref(entry.route, params);
      return { ...entry, params };
    } catch {
      /* Unknown or malformed route parameter. */
    }
  }
  return undefined;
}

export function routeIdOf(app: UrlApp, route: RouteDefinition): RouteId {
  const entry = routeEntries(app).find(
    (item) => item.route === route || item.route.path === route.path,
  );
  if (!entry) throw new Error("Unknown URL registry descriptor");
  return entry.id;
}

export function routeBreadcrumbTrail(app: UrlApp, pathname: string) {
  const match = matchUrlRoute(app, pathname);
  if (!match) return [];
  const result = [{ id: match.id, route: match.route, href: routeHref(match.route, match.params) }];
  const visited = new Set<RouteId>([match.id]);
  let parent = match.route.parent as RouteId | undefined;
  while (parent && !visited.has(parent)) {
    const entry = findRouteEntry(parent);
    if (!entry) break;
    visited.add(parent);
    result.unshift({ ...entry, href: routeHref(entry.route, match.params) });
    parent = entry.route.parent as RouteId | undefined;
  }
  return result;
}

/** Return targets must be canonical protected routes or exact compatibility templates.
 * The origin/mount checks in auth-redirect remain a separate boundary. */
export function isProtectedReturnPath(app: UrlApp, pathname: string): boolean {
  if (
    !pathname.startsWith("/") ||
    pathname.includes("//") ||
    /[\\?#]/u.test(pathname) ||
    Array.from(pathname).some(
      (character) => character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127,
    ) ||
    /%2f|%5c|%00/i.test(pathname)
  )
    return false;

  const canonical = matchUrlRoute(app, pathname);
  if (canonical) return canonical.route.access === "session";

  const parts = pathname.replace(/\/+$/, "").split("/");
  return legacyProtectedAliases[app].some((alias) => {
    const params = matchTemplateParams(alias.path, parts);
    if (!params || findRouteEntry(alias.target)?.route.access !== "session") return false;
    if (alias.uuidParam && !z.uuid().safeParse(params[alias.uuidParam]).success) return false;
    if (alias.excluded && params[alias.excluded.param] === alias.excluded.value) return false;
    try {
      // Reuse the registry's safe decoded parameter validation for legacy paths too.
      routeHref(alias, params);
      return true;
    } catch {
      return false;
    }
  });
}
