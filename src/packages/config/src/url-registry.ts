/**
 * Browser-safe, domain-neutral URL registry. Framework file-route IDs remain literals.
 * Route IDs are app + descriptor key; labels are message keys and icons are tokens only.
 */
export const urlLocales = ["en-IN", "en-US", "ur-IN", "hi-IN"] as const;
export type UrlLocale = (typeof urlLocales)[number];
export type UrlApp = "web" | "auth" | "console";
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
  | "auth.activity.total"
  | "console.users.total"
  | "console.roles.total"
  | "console.audits.total";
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
  },
  auth: {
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
    account: {
      path: "/$locale/account",
      labelKey: "AuthSections.overview",
      ancestorLabelKey: "Web.nav.account",
      titleKey: "AuthSections.overview",
      descriptionKey: "AuthSections.overviewDescription",
      access: "session",
      icon: "layout-dashboard",
      group: "auth.personal",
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
      parent: "auth.account",
      group: "auth.personal",
      order: 1,
      sidebar: true,
      tab: true,
      searchable: true,
    },
    activity: {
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
      parent: "auth.account",
      group: "auth.personal",
      order: 2,
      sidebar: true,
      tab: true,
      searchAliases: ["personal activity", "events"],
      searchable: true,
    },
    activityDetail: {
      path: "/$locale/account/activity/$activityId",
      labelKey: "Web.pages.activityDetail.title",
      titleKey: "Web.pages.activityDetail.title",
      access: "session",
      descriptionKey: "Web.pages.activityDetail.description",
      icon: "activity",
      parent: "auth.activity",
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
      parent: "auth.account",
      group: "auth.personal",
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
      parent: "auth.account",
      group: "auth.security",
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
      parent: "auth.security",
      group: "auth.security",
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
      parent: "auth.security",
      group: "auth.security",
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
      parent: "auth.security",
      group: "auth.security",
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
      parent: "auth.security",
      group: "auth.security",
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
      parent: "auth.security",
      group: "auth.security",
      order: 4,
      sidebar: true,
      tab: true,
      searchable: true,
    },
    appearance: {
      path: "/$locale/account/appearance",
      labelKey: "AuthSections.appearance",
      titleKey: "AuthSections.appearance",
      descriptionKey: "AuthSections.appearanceDescription",
      access: "session",
      icon: "settings",
      parent: "auth.account",
      group: "auth.appearance",
      order: 2,
      sidebar: true,
      sidebarDisclosure: true,
      searchable: false,
    },
    theme: {
      path: "/$locale/account/appearance/theme",
      labelKey: "AuthSections.theme",
      titleKey: "AuthSections.theme",
      descriptionKey: "AuthSections.themeDescription",
      access: "session",
      icon: "settings",
      parent: "auth.appearance",
      group: "auth.appearance",
      order: 0,
      sidebar: true,
      tab: true,
      searchable: true,
    },
    density: {
      path: "/$locale/account/appearance/density",
      labelKey: "AuthSections.density",
      titleKey: "AuthSections.density",
      descriptionKey: "AuthSections.densityDescription",
      access: "session",
      icon: "settings",
      parent: "auth.appearance",
      group: "auth.appearance",
      order: 1,
      sidebar: true,
      tab: true,
      searchable: true,
    },
    sidebar: {
      path: "/$locale/account/appearance/sidebar",
      labelKey: "AuthSections.sidebar",
      titleKey: "AuthSections.sidebar",
      descriptionKey: "AuthSections.sidebarDescription",
      access: "session",
      icon: "layout-dashboard",
      parent: "auth.appearance",
      group: "auth.appearance",
      order: 2,
      sidebar: true,
      tab: true,
      searchable: true,
    },
    zoom: {
      path: "/$locale/account/appearance/zoom",
      labelKey: "AuthSections.zoom",
      titleKey: "AuthSections.zoom",
      descriptionKey: "AuthSections.zoomDescription",
      access: "session",
      icon: "settings",
      parent: "auth.appearance",
      group: "auth.appearance",
      order: 3,
      sidebar: true,
      tab: true,
      searchable: true,
    },
    languageRegion: {
      path: "/$locale/account/language-region",
      labelKey: "AuthSections.languageRegion",
      titleKey: "AuthSections.languageRegion",
      descriptionKey: "AuthSections.languageRegionDescription",
      access: "session",
      icon: "calendar-clock",
      parent: "auth.account",
      group: "auth.languageRegion",
      order: 3,
      sidebar: true,
      sidebarDisclosure: true,
      searchable: false,
    },
    language: {
      path: "/$locale/account/language-region/language",
      labelKey: "AuthSections.language",
      titleKey: "AuthSections.language",
      descriptionKey: "AuthSections.languageDescription",
      access: "session",
      icon: "settings",
      parent: "auth.languageRegion",
      group: "auth.languageRegion",
      order: 0,
      sidebar: true,
      tab: true,
      searchable: true,
    },
    region: {
      path: "/$locale/account/language-region/region",
      labelKey: "AuthSections.region",
      titleKey: "AuthSections.region",
      descriptionKey: "AuthSections.regionDescription",
      access: "session",
      icon: "house",
      parent: "auth.languageRegion",
      group: "auth.languageRegion",
      order: 1,
      sidebar: true,
      tab: true,
      searchable: true,
    },
    currency: {
      path: "/$locale/account/language-region/currency",
      labelKey: "AuthSections.currency",
      titleKey: "AuthSections.currency",
      descriptionKey: "AuthSections.currencyDescription",
      access: "session",
      icon: "coins",
      parent: "auth.languageRegion",
      group: "auth.languageRegion",
      order: 2,
      sidebar: true,
      tab: true,
      searchable: true,
    },
    dateTime: {
      path: "/$locale/account/language-region/date-time",
      labelKey: "AuthSections.dateTime",
      titleKey: "AuthSections.dateTime",
      descriptionKey: "AuthSections.dateTimeDescription",
      access: "session",
      icon: "calendar-clock",
      parent: "auth.languageRegion",
      group: "auth.languageRegion",
      order: 3,
      sidebar: true,
      tab: true,
      searchable: true,
    },
    numbers: {
      path: "/$locale/account/language-region/numbers",
      labelKey: "AuthSections.numbers",
      titleKey: "AuthSections.numbers",
      descriptionKey: "AuthSections.numbersDescription",
      access: "session",
      icon: "chart-line",
      parent: "auth.languageRegion",
      group: "auth.languageRegion",
      order: 4,
      sidebar: true,
      tab: true,
      searchable: true,
    },
    privacyData: {
      path: "/$locale/account/privacy-data",
      labelKey: "AuthSections.privacyData",
      titleKey: "AuthSections.privacyData",
      descriptionKey: "AuthSections.privacyDataDescription",
      access: "session",
      icon: "shield",
      parent: "auth.account",
      group: "auth.privacyData",
      order: 4,
      sidebar: true,
      sidebarDisclosure: true,
      searchable: false,
    },
    consents: {
      path: "/$locale/account/privacy-data/consents",
      labelKey: "AuthSections.consents",
      titleKey: "AuthSections.consents",
      descriptionKey: "AuthSections.consentsDescription",
      access: "session",
      icon: "shield-check",
      parent: "auth.privacyData",
      group: "auth.privacyData",
      order: 0,
      sidebar: true,
      tab: true,
      searchable: true,
    },
    legalAcceptance: {
      path: "/$locale/account/privacy-data/legal-acceptance",
      labelKey: "AuthSections.legalAcceptance",
      titleKey: "AuthSections.legalAcceptance",
      descriptionKey: "AuthSections.legalAcceptanceDescription",
      access: "session",
      icon: "clipboard-list",
      parent: "auth.privacyData",
      group: "auth.privacyData",
      order: 1,
      sidebar: true,
      tab: true,
      searchable: true,
    },
    dataExport: {
      path: "/$locale/account/privacy-data/data-export",
      labelKey: "AuthSections.dataExport",
      titleKey: "AuthSections.dataExport",
      descriptionKey: "AuthSections.dataExportDescription",
      access: "session",
      icon: "database",
      parent: "auth.privacyData",
      group: "auth.privacyData",
      order: 2,
      sidebar: true,
      tab: true,
      searchable: true,
    },
    accountDeletion: {
      path: "/$locale/account/privacy-data/account-deletion",
      labelKey: "AuthSections.accountDeletion",
      titleKey: "AuthSections.accountDeletion",
      descriptionKey: "AuthSections.accountDeletionDescription",
      access: "session",
      icon: "trash",
      parent: "auth.privacyData",
      group: "auth.privacyData",
      order: 3,
      sidebar: true,
      tab: true,
      searchable: true,
    },
    helpSupport: {
      path: "/$locale/account/help-support",
      labelKey: "AuthSections.helpSupport",
      titleKey: "AuthSections.helpSupport",
      descriptionKey: "AuthSections.helpSupportDescription",
      access: "session",
      icon: "user-circle",
      parent: "auth.account",
      group: "auth.helpSupport",
      order: 5,
      sidebar: true,
      sidebarDisclosure: true,
      searchable: false,
    },
    supportOverview: {
      path: "/$locale/account/help-support/overview",
      labelKey: "AuthSections.supportOverview",
      titleKey: "AuthSections.supportOverview",
      descriptionKey: "AuthSections.supportOverviewDescription",
      access: "session",
      icon: "clipboard-list",
      parent: "auth.helpSupport",
      group: "auth.helpSupport",
      order: 0,
      sidebar: true,
      tab: true,
      searchable: true,
    },
    supportTickets: {
      path: "/$locale/account/help-support/support-tickets",
      labelKey: "AuthSections.supportTickets",
      titleKey: "AuthSections.supportTickets",
      descriptionKey: "AuthSections.supportTicketsDescription",
      access: "session",
      icon: "clipboard-list",
      parent: "auth.helpSupport",
      group: "auth.helpSupport",
      order: 1,
      sidebar: true,
      tab: true,
      searchable: true,
    },
  },
  console: {
    root: {
      path: "/",
      labelKey: "Console.brand",
      titleKey: "Console.brand",
      access: "public",
      searchable: false,
    },
    signIn: {
      path: "/sign-in",
      labelKey: "Auth.signIn",
      titleKey: "Auth.signIn",
      access: "public",
      searchable: false,
    },
    forbidden: {
      path: "/forbidden",
      labelKey: "RouteStates.forbidden.title",
      titleKey: "RouteStates.forbidden.title",
      access: "public",
      searchable: false,
    },
    dashboard: {
      path: "/dashboard",
      labelKey: "Console.dashboard",
      titleKey: "Console.dashboard",
      access: "admin",
      descriptionKey: "Console.dashboardDescription",
      icon: "layout-dashboard",
      group: "console.main",
      order: 0,
      sidebar: true,
      searchAliases: ["overview", "operator"],
      searchable: true,
      roles: ["admin"],
    },
    management: {
      path: "/management",
      labelKey: "Console.groups.management",
      titleKey: "Console.managementTitle",
      access: "admin",
      descriptionKey: "Console.managementDescription",
      icon: "users",
      group: "console.management",
      order: 0,
      searchable: false,
      roles: ["admin"],
    },
    users: {
      path: "/management/users",
      count: {
        source: "console.users.total",
        placements: ["sidebar", "tab", "breadcrumb", "search"],
        labelKey: "Shell.itemCount",
      },
      labelKey: "Console.users",
      titleKey: "Console.users",
      access: "admin",
      descriptionKey: "Console.usersDescription",
      icon: "users",
      parent: "console.management",
      group: "console.management",
      order: 1,
      sidebar: true,
      tab: true,
      searchAliases: ["accounts", "users"],
      searchable: true,
      roles: ["admin"],
    },
    userDetail: {
      path: "/management/users/$userId",
      labelKey: "Console.userDetail",
      titleKey: "Console.userDetail",
      access: "admin",
      descriptionKey: "Console.userDetailDescription",
      icon: "user",
      parent: "console.users",
      searchable: false,
      roles: ["admin"],
    },
    userRoles: {
      path: "/management/users/$userId/roles",
      labelKey: "Console.userRoles",
      titleKey: "Console.userRoles",
      access: "admin",
      descriptionKey: "Console.userRolesDescription",
      icon: "shield",
      parent: "console.userDetail",
      searchable: false,
      roles: ["admin"],
    },
    userStatus: {
      path: "/management/users/$userId/status",
      labelKey: "Console.userStatus",
      titleKey: "Console.userStatus",
      access: "admin",
      descriptionKey: "Console.userStatusDescription",
      icon: "user",
      parent: "console.userDetail",
      searchable: false,
      roles: ["admin"],
    },
    userSessions: {
      path: "/management/users/$userId/sessions",
      labelKey: "Console.userSessions",
      titleKey: "Console.userSessions",
      access: "admin",
      descriptionKey: "Console.userSessionsDescription",
      icon: "user",
      parent: "console.userDetail",
      searchable: false,
      roles: ["admin"],
    },
    roles: {
      path: "/management/roles",
      count: {
        source: "console.roles.total",
        placements: ["sidebar", "tab", "breadcrumb", "search"],
        labelKey: "Shell.itemCount",
      },
      labelKey: "Console.roles",
      titleKey: "Console.roles",
      access: "admin",
      descriptionKey: "Console.rolesDescription",
      icon: "shield",
      parent: "console.management",
      group: "console.management",
      order: 2,
      sidebar: true,
      tab: true,
      searchAliases: ["permissions", "access"],
      searchable: true,
      roles: ["admin"],
    },
    roleDetail: {
      path: "/management/roles/$roleId",
      labelKey: "Console.roleDetail",
      titleKey: "Console.roleDetail",
      access: "admin",
      descriptionKey: "Console.roleDetailDescription",
      icon: "shield",
      parent: "console.roles",
      searchable: false,
      roles: ["admin"],
    },
    sessions: {
      path: "/management/sessions",
      labelKey: "Console.sessions",
      titleKey: "Console.sessions",
      access: "admin",
      descriptionKey: "Console.sessionsDescription",
      icon: "user",
      parent: "console.management",
      group: "console.management",
      order: 3,
      sidebar: true,
      tab: true,
      searchAliases: ["login sessions"],
      searchable: true,
      roles: ["admin"],
    },
    system: {
      path: "/system",
      labelKey: "Console.groups.system",
      titleKey: "Console.systemTitle",
      access: "admin",
      descriptionKey: "Console.systemDescription",
      icon: "activity",
      group: "console.system",
      order: 0,
      searchable: false,
      roles: ["admin"],
    },
    audits: {
      path: "/system/audits",
      count: {
        source: "console.audits.total",
        placements: ["sidebar", "tab", "breadcrumb", "search"],
        labelKey: "Shell.itemCount",
      },
      labelKey: "Console.audits",
      titleKey: "Console.audits",
      access: "admin",
      descriptionKey: "Console.auditsDescription",
      icon: "clipboard-list",
      parent: "console.system",
      group: "console.system",
      order: 1,
      sidebar: true,
      tab: true,
      searchAliases: ["audit log", "history"],
      searchable: true,
      roles: ["admin"],
    },
    auditDetail: {
      path: "/system/audits/$auditId",
      labelKey: "Console.auditDetail",
      titleKey: "Console.auditDetail",
      access: "admin",
      descriptionKey: "Console.auditDetailDescription",
      icon: "clipboard-list",
      parent: "console.audits",
      searchable: false,
      roles: ["admin"],
    },
    health: {
      path: "/system/health",
      labelKey: "Console.health",
      titleKey: "Console.health",
      access: "admin",
      descriptionKey: "Console.healthDescription",
      icon: "activity",
      parent: "console.system",
      group: "console.system",
      order: 2,
      sidebar: true,
      tab: true,
      searchAliases: ["monitoring", "status"],
      searchable: true,
      roles: ["admin"],
    },
    stats: {
      path: "/system/stats",
      labelKey: "Console.stats",
      titleKey: "Console.stats",
      access: "admin",
      descriptionKey: "Console.statsDescription",
      icon: "activity",
      parent: "console.system",
      searchable: false,
      roles: ["admin"],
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
    resources: [urlRegistry.web.library],
    libraryChildren: [urlRegistry.web.history, urlRegistry.web.activity, urlRegistry.web.storage],
    libraryTabs: [
      urlRegistry.web.library,
      urlRegistry.web.history,
      urlRegistry.web.activity,
      urlRegistry.web.storage,
    ],
    preferences: [urlRegistry.web.settings],
  },
  auth: {
    sidebar: [
      urlRegistry.auth.account,
      urlRegistry.auth.profile,
      urlRegistry.auth.activity,
      urlRegistry.auth.notifications,
      urlRegistry.auth.sessions,
      urlRegistry.auth.password,
      urlRegistry.auth.connectedAccounts,
      urlRegistry.auth.deviceAuthorization,
      urlRegistry.auth.permissions,
      urlRegistry.auth.theme,
      urlRegistry.auth.density,
      urlRegistry.auth.sidebar,
      urlRegistry.auth.zoom,
      urlRegistry.auth.language,
      urlRegistry.auth.region,
      urlRegistry.auth.currency,
      urlRegistry.auth.dateTime,
      urlRegistry.auth.numbers,
      urlRegistry.auth.consents,
      urlRegistry.auth.legalAcceptance,
      urlRegistry.auth.dataExport,
      urlRegistry.auth.accountDeletion,
      urlRegistry.auth.supportOverview,
      urlRegistry.auth.supportTickets,
    ],
    personal: [
      urlRegistry.auth.account,
      urlRegistry.auth.profile,
      urlRegistry.auth.activity,
      urlRegistry.auth.notifications,
    ],
    sections: [
      {
        parent: urlRegistry.auth.security,
        children: [
          urlRegistry.auth.sessions,
          urlRegistry.auth.password,
          urlRegistry.auth.connectedAccounts,
          urlRegistry.auth.deviceAuthorization,
          urlRegistry.auth.permissions,
        ],
      },
      {
        parent: urlRegistry.auth.appearance,
        children: [
          urlRegistry.auth.theme,
          urlRegistry.auth.density,
          urlRegistry.auth.sidebar,
          urlRegistry.auth.zoom,
        ],
      },
      {
        parent: urlRegistry.auth.languageRegion,
        children: [
          urlRegistry.auth.language,
          urlRegistry.auth.region,
          urlRegistry.auth.currency,
          urlRegistry.auth.dateTime,
          urlRegistry.auth.numbers,
        ],
      },
      {
        parent: urlRegistry.auth.privacyData,
        children: [
          urlRegistry.auth.consents,
          urlRegistry.auth.legalAcceptance,
          urlRegistry.auth.dataExport,
          urlRegistry.auth.accountDeletion,
        ],
      },
      {
        parent: urlRegistry.auth.helpSupport,
        children: [urlRegistry.auth.supportOverview, urlRegistry.auth.supportTickets],
      },
    ],
  },
  console: {
    main: [urlRegistry.console.dashboard],
    management: [
      urlRegistry.console.users,
      urlRegistry.console.roles,
      urlRegistry.console.sessions,
    ],
    system: [urlRegistry.console.audits, urlRegistry.console.health],
  },
} as const;

export const urlNavigationGroups = {
  "web.main": { labelKey: "Web.nav.mainGroup", order: 0 },
  "web.finance": { labelKey: "Web.nav.financeGroup", order: 1 },
  "web.masters": { labelKey: "Web.nav.mastersGroup", order: 2 },
  "web.resources": { labelKey: "Web.nav.resourcesGroup", order: 3 },
  "web.library": { labelKey: "Web.sections.libraryTitle", order: 1 },
  "web.preferences": { labelKey: "Web.nav.settingsGroup", order: 4 },
  "auth.personal": { labelKey: "AuthSections.personal", order: 0 },
  "auth.security": { labelKey: "AuthSections.security", order: 1 },
  "auth.appearance": { labelKey: "AuthSections.appearance", order: 2 },
  "auth.languageRegion": { labelKey: "AuthSections.languageRegion", order: 3 },
  "auth.privacyData": { labelKey: "AuthSections.privacyData", order: 4 },
  "auth.helpSupport": { labelKey: "AuthSections.helpSupport", order: 5 },
  "console.main": { labelKey: "Console.operatorTools", order: 0 },
  "console.management": { labelKey: "Console.groups.management", order: 1 },
  "console.system": { labelKey: "Console.groups.system", order: 2 },
} as const;

/** Historical URL families remain safe return destinations but are not canonical navigation. */
export const legacyUrlFamilies = {
  web: [
    "storage",
    "file-management",
    "workspace",
    "stats",
    "files",
    "folders",
    "uploads",
    "categories",
    "tags",
    "account",
    "activity",
    "notifications",
  ],
  auth: ["activity", "notifications"],
  console: ["users", "roles", "sessions", "audits", "health", "stats"],
} as const;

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

export function isProtectedReturnPath(app: UrlApp, pathname: string): boolean {
  const segments = pathname.split("/").filter(Boolean);
  if (app === "console") {
    const root = segments[0];
    const roots = Object.values(urlRegistry.console)
      .filter((item) => item.access === "admin")
      .map((item) => item.path.split("/")[1]);
    return Boolean(
      root &&
        (roots.some((item) => item === root) ||
          legacyUrlFamilies.console.some((item) => item === root)),
    );
  }
  if (!urlLocales.some((item) => item === segments[0])) return false;
  const root = segments[1];
  if (app === "auth") {
    if (root !== urlRegistry.auth.account.path.split("/")[2]) return false;
    if (segments.length === 2) return true;
    return [
      urlRegistry.auth.activity,
      urlRegistry.auth.notifications,
      urlRegistry.auth.security,
      urlRegistry.auth.appearance,
    ].some((item) => item.path.split("/")[3] === segments[2]);
  }
  const roots = Object.values(urlRegistry.web)
    .filter((item) => item.access === "session")
    .map((item) => item.path.split("/")[2]);
  return Boolean(
    root &&
      (roots.some((item) => item === root) || legacyUrlFamilies.web.some((item) => item === root)),
  );
}
