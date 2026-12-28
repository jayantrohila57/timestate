import { describe, expect, it } from "vitest";

import { committedRoutePathname } from "@timestate/feature-url-registry";

const oldPath = "/en-IN/library/history";
const newPath = "/en-IN/banking/bank-accounts";
const base = {
  location: { pathname: newPath },
  resolvedLocation: { pathname: oldPath },
  status: "pending" as const,
};

describe("committed breadcrumb path", () => {
  it("retains the old breadcrumb after the URL changes before the page commits", () => {
    expect(
      committedRoutePathname({ ...base, matches: [{ pathname: oldPath, status: "success" }] }),
    ).toBe(oldPath);
  });
  it("keeps the resolved breadcrumb during a pending boundary", () => {
    expect(
      committedRoutePathname({ ...base, matches: [{ pathname: newPath, status: "pending" }] }),
    ).toBe(oldPath);
  });
  it("renders the incoming breadcrumb during the same commit as incoming matches", () => {
    expect(
      committedRoutePathname({ ...base, matches: [{ pathname: newPath, status: "success" }] }),
    ).toBe(newPath);
  });
  it("honors the final resolved URL, including not-found and redirects", () => {
    expect(
      committedRoutePathname({
        ...base,
        status: "idle",
        resolvedLocation: { pathname: newPath },
        matches: [{ pathname: "/en-IN", status: "notFound" }],
      }),
    ).toBe(newPath);
  });
  it("uses the initial URL before any matches commit", () => {
    expect(committedRoutePathname({ ...base, resolvedLocation: undefined, matches: [] })).toBe(
      newPath,
    );
  });
  it("does not display an interrupted pending target", () => {
    const final = "/en-IN/retirement/provident-funds";
    expect(
      committedRoutePathname({
        ...base,
        location: { pathname: final },
        matches: [{ pathname: oldPath, status: "success" }],
      }),
    ).toBe(oldPath);
    expect(
      committedRoutePathname({
        ...base,
        location: { pathname: final },
        matches: [{ pathname: final, status: "success" }],
      }),
    ).toBe(final);
  });
});
