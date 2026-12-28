import type { RouteDefinition, UrlApp } from "./url-registry.js";

import { describe, expect, it } from "vitest";

import { absoluteAppHref, createAppBackNavigation, safeAppReturnTo } from "./auth-redirect.js";
import {
  findRouteEntry,
  isProtectedReturnPath,
  legacyProtectedAliases,
  routeEntries,
  routeHref,
  urlLocales,
  urlRegistry,
} from "./url-registry.js";

const origin = "https://timestate.localhost";
const origins = { webOrigin: origin, gatewayOrigin: origin };
const fallback = `${origin}/en-IN/overview`;
describe("browser gateway navigation", () => {
  it.each(urlLocales)(
    "allows protected Web paths in %s and rejects retired Auth and Console",
    (locale) => {
      const auth = `${origin}/auth/${locale}/account/security/sessions`;
      const web = absoluteAppHref(
        "web",
        routeHref(urlRegistry.web.overview, { locale }),
        origin,
        origin,
      );
      const navigation = createAppBackNavigation("web", origins, fallback);
      expect(navigation.trustedHref(auth)).toBeUndefined();
      expect(navigation.trustedHref(web)).toBe(web);
      expect(navigation.isSameAppHref(auth)).toBe(false);
      expect(navigation.isSameAppHref(web)).toBe(true);
      for (const old of [
        `${origin}/${locale}/console/dashboard`,
        `${origin}/console/${locale}/dashboard`,
        `${origin}/console/management/users`,
        "http://localhost:4007/dashboard",
      ])
        expect(safeAppReturnTo(old, origins, fallback)).toBe(fallback);
    },
  );
  it("rejects external and unsafe paths", () => {
    for (const value of [
      "https://example.com/en-IN/overview",
      `${origin}/fr-FR/overview`,
      `${origin}/auth/en-IN/sign-in`,
      `${origin}/en-IN/not-real`,
      `${origin}/en-IN//overview`,
      `${origin}/en-IN/%2foverview`,
    ])
      expect(safeAppReturnTo(value, origins, fallback)).toBe(fallback);
  });
});

const apps = ["web"] as const;
const sampleUuid = "fbb8aab4-7f59-4af8-a46d-d2ed4e400913";
const directOrigins = { webOrigin: "http://localhost:4000" };
const directFallback = absoluteAppHref(
  "web",
  routeHref(urlRegistry.web.overview, { locale: "en-IN" }),
  directOrigins.webOrigin,
);

function assertCanonicalRoute(app: UrlApp, route: RouteDefinition, id: string, locale: string) {
  const path = routeHref(
    route,
    { locale, activityId: "activity-safe", uploadId: sampleUuid },
    { search: "view=list", hash: "anchor" },
  );
  const bare = path.split(/[?#]/, 1)[0] ?? "";
  const allowed = route.access === "session";
  expect(isProtectedReturnPath(app, bare), id).toBe(allowed);
  const gatewayHref = absoluteAppHref(app, path, origin, origin);
  expect(safeAppReturnTo(gatewayHref, origins, fallback), id).toBe(
    allowed ? gatewayHref : fallback,
  );
  const directHref = absoluteAppHref(app, path, directOrigins.webOrigin);
  expect(safeAppReturnTo(directHref, directOrigins, directFallback), id).toBe(
    allowed ? directHref : directFallback,
  );
  const back = createAppBackNavigation(app, origins, fallback);
  expect(back.trustedHref(gatewayHref), id).toBe(allowed ? gatewayHref : undefined);
  expect(back.isSameAppHref(gatewayHref), id).toBe(allowed);
}

describe("registry-driven protected return paths", () => {
  it.each(urlLocales)(
    "accepts each registered session route without accepting public routes in %s",
    (locale) => {
      for (const app of apps) {
        for (const { route, id } of routeEntries(app)) assertCanonicalRoute(app, route, id, locale);
      }
    },
  );

  it.each(urlLocales)("trusts only registered legacy protected templates in %s", (locale) => {
    for (const app of apps) {
      for (const alias of legacyProtectedAliases[app]) {
        expect(findRouteEntry(alias.target)?.route.access).toBe("session");
        const path = routeHref(
          alias,
          {
            locale,
            fileId: sampleUuid,
            folderId: sampleUuid,
            activityId: "safe-activity",
            uploadId: sampleUuid,
            tagId: "old-tag",
          },
          { search: "folderId=existing", hash: "details" },
        );
        const gatewayHref = absoluteAppHref(app, path, origin, origin);
        expect(safeAppReturnTo(gatewayHref, origins, fallback), alias.path).toBe(gatewayHref);
      }
    }
  });

  it.each([
    "/en-IN/overview/unknown",
    "/en-IN/banking/random",
    "/en-IN/library/history/not-safe%2Fmore",
    "/en-IN/library/history/%5Cfoo",
    "/en-IN/library/history/%00",
    "/en-IN/library/history/%ZZ",
    "/en-IN/library/files/not-a-uuid/edit",
    "/en-IN/files/create/edit",
    "/en-IN/folders/invalid",
    "/en-IN/folders/create/edit",
    "/en-IN/tags/create/edit",
    "/en-IN/file-management/unpublished",
    "/en-IN/account/unknown",
    "/en-IN/account",
    "/en-IN/account/profile",
    "/en-IN/settings",
    "/en-IN/settings/appearance/theme",
    "/en-IN/library/storage",
    "/en-IN/library/activity",
    "/en-IN/file-management/activity",
    "/en-IN/storage",
    "/en-IN/account/activity/foo/bar",
    "/auth/en-IN/account/privacy-data/unknown",
    "/auth/en-IN/account/privacy-data/consents",
    "/auth/en-IN/account/profile",
    "/auth/en-IN/account/appearance/theme",
    "/auth/en-IN/account/help-support/overview",
    "/en-IN/account/privacy-data/consents",
    "/en-IN/legal-privacy/privacy-data",
    "/en-IN/legal-privacy/privacy-data/consents",
    "/en-IN/legal-privacy/privacy-data/legal-acceptance",
    "/en-IN/legal-privacy/privacy-data/data-export",
    "/en-IN/legal-privacy/privacy-data/account-deletion",
    "/en-IN/legal-privacy/help-support/overview",
    "/en-IN/help-support",
    "/auth/en-IN/account/profile/extra",
    "/auth/en-IN/activity/foo/bar",
    "/auth/en-IN/activity/%00",
    "/auth/en-IN/account/activity/%2F",
    "/auth/en-IN/account/activity/%5C",
    "/auth/en-IN/account/activity/%ZZ",
    "/auth/en-IN/account/activity/%0A",
    "/auth/en-IN/sign-in",
    "/auth/en-IN/sign-up",
    "/en-IN/sign-in",
    "/en-IN/sign-up",
    "/auth/fr-FR/account/profile",
    "/en-IN//overview",
    "/console/en-IN/dashboard",
  ])("rejects unmatched or unsafe paths: %s", (pathname) => {
    expect(safeAppReturnTo(origin + pathname, origins, fallback)).toBe(fallback);
  });

  it("preserves encoded opaque IDs, safe query/hash, and legacy cross-app targets", () => {
    const authHref = `${origin}/auth/en-IN/account/activity/activity%20id?source=test#details`;
    expect(safeAppReturnTo(authHref, origins, fallback)).toBe(fallback);
    const alias = `${origin}/en-IN/account/activity/older-id?source=test#details`;
    expect(safeAppReturnTo(alias, origins, fallback)).toBe(fallback);
    const navigation = createAppBackNavigation("web", origins, fallback);
    expect(navigation.isSameAppHref(alias)).toBe(false);
    expect(navigation.isSameAppHref(authHref)).toBe(false);
    for (const value of [
      "https://evil.test/auth/en-IN/account/profile",
      "https://user:pass@timestate.localhost/auth/en-IN/account/profile",
      "ftp://timestate.localhost/en-IN/overview",
      "//timestate.localhost/en-IN/overview",
      "https://timestate.localhost/auth/en-IN/account/%2Fprofile",
    ])
      expect(safeAppReturnTo(value, origins, fallback)).toBe(fallback);
  });
});
