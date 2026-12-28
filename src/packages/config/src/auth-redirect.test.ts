import { describe, expect, it } from "vitest";

import {
  absoluteAppHref,
  canonicalConsoleGatewayPath,
  createAppBackNavigation,
  safeAppReturnTo,
} from "./auth-redirect.js";
import { routeHref, urlRegistry } from "./url-registry.js";

const origin = "https://timestate.localhost";
const origins = {
  authOrigin: origin,
  webOrigin: origin,
  consoleOrigin: origin,
  gatewayOrigin: origin,
};
const fallback = `${origin}/en-IN/overview`;

describe("Console gateway navigation", () => {
  it("generates the Console URL without a Web locale", () => {
    expect(
      absoluteAppHref("console", routeHref(urlRegistry.console.dashboard, {}), origin, origin),
    ).toBe(`${origin}/console/dashboard`);
  });
  it.each(["en-IN", "en-US", "hi-IN", "ur-IN"])(
    "canonicalizes history for %s on either side of the mount",
    (locale) => {
      expect(canonicalConsoleGatewayPath(`/${locale}/console`)).toBe("/console/dashboard");
      expect(canonicalConsoleGatewayPath(`/${locale}/console/management/users`)).toBe(
        "/console/management/users",
      );
      expect(canonicalConsoleGatewayPath(`/console/${locale}/management/users`)).toBe(
        "/console/management/users",
      );
      const navigation = createAppBackNavigation("web", origins, fallback);
      expect(
        navigation.trustedHref(`${origin}/${locale}/console/management/users?offset=10#users`),
      ).toBe(`${origin}/console/management/users?offset=10#users`);
      expect(navigation.isSameAppHref(`${origin}/${locale}/console/management/users`)).toBe(false);
    },
  );
  it("rejects external, unknown, public and ambiguous paths", () => {
    for (const value of [
      "https://example.com/en-IN/console/dashboard",
      `${origin}/fr-FR/console/dashboard`,
      `${origin}/en-IN/console/sign-in`,
      `${origin}/en-IN/console/not-real`,
      `${origin}/en-IN/console//dashboard`,
      `${origin}/en-IN/console/%2fmanagement`,
    ]) {
      expect(safeAppReturnTo(value, origins, fallback)).toBe(fallback);
    }
  });
});
