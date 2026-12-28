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
  titleKey: string;
  descriptionKey?: string;
  icon?: RouteIcon;
  parent?: string;
  access: RouteAccess;
  roles?: readonly string[];
  group?: string;
  order?: number;
  sidebar?: boolean;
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
      group: "web.library",
      order: 3,
      sidebar: true,
      tab: true,
      searchAliases: ["trash", "deleted"],
      searchable: true,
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
      labelKey: "Web.nav.account",
      titleKey: "Web.sections.personalTitle",
      access: "session",
      descriptionKey: "Web.sections.personalDescription",
      icon: "user-circle",
      group: "auth.personal",
      order: 0,
      sidebar: true,
      tab: true,
      searchAliases: ["profile", "personal", "account"],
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
      order: 1,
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
      order: 2,
      tab: true,
      searchAliases: ["inbox", "alerts"],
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
    resources: [urlRegistry.web.library],
    libraryChildren: [
      urlRegistry.web.history,
      urlRegistry.web.activity,
      urlRegistry.web.bin,
      urlRegistry.web.storage,
    ],
    libraryTabs: [
      urlRegistry.web.library,
      urlRegistry.web.history,
      urlRegistry.web.activity,
      urlRegistry.web.bin,
      urlRegistry.web.storage,
    ],
    preferences: [urlRegistry.web.settings],
  },
  auth: {
    sidebar: [urlRegistry.auth.account],
    personal: [urlRegistry.auth.account, urlRegistry.auth.activity, urlRegistry.auth.notifications],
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
  "web.resources": { labelKey: "Web.nav.resourcesGroup", order: 1 },
  "web.library": { labelKey: "Web.sections.libraryTitle", order: 1 },
  "web.preferences": { labelKey: "Web.nav.settingsGroup", order: 2 },
  "auth.personal": { labelKey: "Web.groups.personal", order: 0 },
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
    return [urlRegistry.auth.activity, urlRegistry.auth.notifications].some(
      (item) => item.path.split("/")[3] === segments[2],
    );
  }
  const roots = Object.values(urlRegistry.web)
    .filter((item) => item.access === "session")
    .map((item) => item.path.split("/")[2]);
  return Boolean(
    root &&
      (roots.some((item) => item === root) || legacyUrlFamilies.web.some((item) => item === root)),
  );
}
