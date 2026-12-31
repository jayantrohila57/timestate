import type { FeedItem } from "@timestate/module-activity/client";
import type { ReactNode } from "react";

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { IntlProvider } from "use-intl";
import { afterEach, describe, expect, it, vi } from "vitest";

import { buildIntlConfigForPreferences, buildUseIntlProviderProps } from "@timestate/feature-intl";
import { feedActionIds, PersonalActivityHeatmap } from "@timestate/module-activity/client";

import { ActivityFeedDetails, ActivityFeedRows } from "./activity-feed";

const locale = "en-IN";
const occurredAt = "2026-12-30T00:00:00.000Z";
const item: FeedItem = {
  id: "audit:opaque-private-id",
  source: "audit",
  category: "account",
  actor: "owner",
  actionId: "report.preferencechange",
  occurredAt,
  outcome: "success",
  resource: "browser-preference",
  preference: "theme",
  affectedCount: null,
  provider: null,
  model: null,
  inputTokens: null,
  outputTokens: null,
  elapsedMs: null,
};
function fixture(children: ReactNode, selectedLocale: "en-IN" | "ur-IN" = locale) {
  const props = buildUseIntlProviderProps(
    buildIntlConfigForPreferences({ locale: selectedLocale }),
  );
  return render(
    <IntlProvider
      locale={props.locale}
      messages={props.messages}
      timeZone={props.timeZone}
      formats={props.formats}
    >
      {children}
    </IntlProvider>,
  );
}
afterEach(cleanup);
describe("categorized activity feed", () => {
  it("groups real rows, opens opaque detail and never shows raw event identifier", () => {
    const onOpen = vi.fn();
    fixture(<ActivityFeedRows items={[item]} locale={locale} onOpen={onOpen} />);
    expect(screen.queryByText(item.id)).toBeNull();
    fireEvent.click(screen.getByRole("button"));
    expect(onOpen).toHaveBeenCalledWith(item.id);
  });
  it("identifies authorized account owner, safely shows field name and marks unknown details", () => {
    fixture(<ActivityFeedDetails item={item} locale={locale} ownerName="Synthetic Owner" />);
    expect(screen.getByText(/Synthetic Owner/u)).toBeTruthy();
    expect(screen.getAllByText(/Not recorded/iu).length).toBeGreaterThan(0);
    expect(screen.queryByText(item.id)).toBeNull();
  });
  it("uses actual AI token fields and preserves pending unknown values", () => {
    fixture(
      <ActivityFeedDetails
        item={{
          ...item,
          source: "ai",
          actor: "ai",
          category: "ai",
          actionId: "document.ocr",
          preference: null,
          outcome: "pending",
          resource: null,
          provider: "gateway",
          model: "qwen/qwen3",
          inputTokens: 17,
          outputTokens: null,
        }}
        locale={locale}
      />,
    );
    expect(screen.getByText("17")).toBeTruthy();
    expect(screen.getByText("qwen/qwen3")).toBeTruthy();
    expect(screen.getAllByText(/Not recorded/iu).length).toBeGreaterThan(1);
  });
  it("shows full rolling year and selects exact UTC day", () => {
    const series = Array.from({ length: 365 }, (_, i) => ({
      key: new Date(Date.UTC(2025, 11, 31 + i)).toISOString(),
      count: i === 364 ? 3 : 0,
      bytes: "0" as const,
    }));
    const select = vi.fn();
    fixture(
      <PersonalActivityHeatmap
        data={{
          domain: "activities",
          from: "2025-12-31T00:00:00.000Z",
          to: occurredAt,
          bucket: "day",
          totalCount: 3,
          totalBytes: "0",
          series,
          breakdown: [],
        }}
        locale={locale}
        maxDays={365}
        compact
        onDateChange={select}
      />,
    );
    const days = screen.getAllByRole("button");
    expect(days).toHaveLength(365);
    expect(days.filter((cell) => cell.tabIndex === 0)).toHaveLength(1);
    days.at(-1)?.focus();
    fireEvent.keyDown(days[364] ?? document.body, { key: "ArrowLeft" });
    expect(document.activeElement).toBe(days[357]);
    fireEvent.click(screen.getByRole("button", { name: /3 events/u }));
    expect(select).toHaveBeenCalledWith("2026-12-30");
  });
  it("does not miscategorize access events or untracked downloads", () => {
    expect(feedActionIds("mcp")).toEqual([
      "authorize.deviceauthorization",
      "revoke.deviceauthorization",
      "invoke.mcp",
    ]);
    expect(feedActionIds("account")).not.toContain("authorize.deviceauthorization");
    expect(feedActionIds("resource")).not.toContain("download.file");
    expect(feedActionIds("ai")).toContain("document.ocr");
  });
});
