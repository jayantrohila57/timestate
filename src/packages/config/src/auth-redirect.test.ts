import { describe, expect, it } from "vitest";

import { absoluteAppHref, createAppBackNavigation, safeAppReturnTo } from "./auth-redirect.js";
import { routeHref, urlLocales, urlRegistry } from "./url-registry.js";

const origin = "https://timestate.localhost";
const origins = { authOrigin: origin, webOrigin: origin, gatewayOrigin: origin };
const fallback = `${origin}/en-IN/overview`;
describe("browser gateway navigation", () => {
  it.each(urlLocales)(
    "allows protected Web and Auth paths in %s and rejects retired Console",
    (locale) => {
      const auth = absoluteAppHref(
        "auth",
        routeHref(urlRegistry.auth.sessions, { locale }),
        origin,
        origin,
      );
      const web = absoluteAppHref(
        "web",
        routeHref(urlRegistry.web.overview, { locale }),
        origin,
        origin,
      );
      const navigation = createAppBackNavigation("web", origins, fallback);
      expect(navigation.trustedHref(auth)).toBe(auth);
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
