import { describe, expect, it } from "vitest";

import {
  allowedMonitoringUrl,
  createMonitoringFilter,
  monitoringIntakeConfig,
} from "./public-monitoring";

const home = "https://timestate.in/en-IN/";
describe("public monitoring privacy boundary", () => {
  it("allowlists only clean public landing and privacy paths on the canonical host", () => {
    expect(allowedMonitoringUrl(home)).toBe(home);
    expect(allowedMonitoringUrl("https://timestate.in/ur-IN/privacy")).toBe(
      "https://timestate.in/ur-IN/privacy",
    );
    for (const url of [
      "https://timestate.in/en-IN/sign-in",
      "https://timestate.in/en-IN/library/secret",
      "https://timestate.in/en-IN/overview",
      "https://timestate.in/en-IN/?token=synthetic",
      "https://timestate.in/en-IN/#account",
      "https://preview.vercel.app/en-IN/",
      "http://localhost:4000/en-IN/",
      "https://timestate.in.evil/en-IN/",
    ])
      expect(allowedMonitoringUrl(url)).toBeNull();
  });
  it("passes only generated same-origin script and intake paths", () => {
    const input = JSON.stringify({
      analytics: {
        scriptSrc: "abc123/script.js",
        viewEndpoint: "/abc123/view",
        eventEndpoint: "https://evil.test/event",
        mode: "debug",
      },
      speedInsights: {
        scriptSrc: "//evil.test/script.js",
        endpoint: "def456/vitals",
        dsn: "secret",
      },
    });
    expect(JSON.parse(monitoringIntakeConfig(input) ?? "null")).toEqual({
      analytics: { scriptSrc: "/abc123/script.js", viewEndpoint: "/abc123/view" },
      speedInsights: { endpoint: "/def456/vitals" },
    });
    for (const invalid of [
      "//evil.test/script.js",
      "https://evil.test/script.js",
      "javascript:abc/script.js",
      "../abc/script.js",
      "abc/../script.js",
      "abc\\script.js",
      "abc/script.js?q=secret",
      "abc/script.js#private",
      "abc/%2e%2e/script.js",
    ]) {
      const config = monitoringIntakeConfig(JSON.stringify({ analytics: { scriptSrc: invalid } }));
      expect(JSON.parse(config ?? "null")).toEqual({ analytics: {}, speedInsights: {} });
    }
    expect(monitoringIntakeConfig("broken")).toBeUndefined();
    expect(monitoringIntakeConfig(undefined)).toBeUndefined();
  });
  it("drops custom events, absent consent, private routes and permanently stops after navigation", () => {
    let current = home;
    let consent = false;
    const filter = createMonitoringFilter(
      home,
      () => current,
      () => consent,
    );
    expect(filter.analytics({ type: "pageview", url: home })).toBeNull();
    consent = true;
    expect(filter.analytics({ type: "pageview", url: home })).toEqual({
      type: "pageview",
      url: home,
    });
    expect(filter.analytics({ type: "event", url: home })).toBeNull();
    expect(filter.speed({ type: "vital", url: home, route: "/private/identifier" })).toEqual({
      type: "vital",
      url: home,
      route: "/en-IN/",
    });
    current = "https://timestate.in/en-IN/library/secret";
    expect(filter.analytics({ type: "pageview", url: home })).toBeNull();
    expect(filter.speed({ type: "vital", url: current })).toBeNull();
    filter.stop();
    current = home;
    expect(filter.analytics({ type: "pageview", url: home })).toBeNull();
  });
});
