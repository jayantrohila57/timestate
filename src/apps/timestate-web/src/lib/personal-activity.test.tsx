import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  activityActionLabel,
  activityFilterForSelection,
  PersonalActivityDetail,
  PersonalActivityFilters,
  PersonalActivityHeatmap,
  PersonalActivityList,
} from "@timestate/module-activity/client";

const locale = "en-IN";
const date = "2026-12-28T00:00:00.000Z";
const day = "2026-12-29T00:00:00.000Z";
const report = {
  id: "test-event",
  actorId: "synthetic-owner",
  actionId: "report.preferencechange",
  targetType: "browser-preference",
  targetId: "theme",
  executionId: "request-test",
  occurredAt: date,
  outcome: null,
  code: null,
};

afterEach(cleanup);

describe("personal activity presentation", () => {
  it("shows actual bucket values, allows a UTC day to be selected and cleared", () => {
    const onDateChange = vi.fn();
    render(
      <PersonalActivityHeatmap
        locale={locale}
        selectedDate="2026-12-29"
        onDateChange={onDateChange}
        data={{
          domain: "activities",
          from: date,
          to: day,
          bucket: "day",
          totalCount: 3,
          totalBytes: "0",
          breakdown: [],
          series: [
            { key: date, count: 0, bytes: "0" },
            { key: day, count: 3, bytes: "0" },
          ],
        }}
      />,
    );
    const firstDay = screen.getByRole("button", { name: /0 events/u });
    const secondDay = screen.getByRole("button", { name: /3 events/u });
    expect(secondDay.getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(firstDay);
    expect(onDateChange).toHaveBeenCalledWith("2026-12-28");
    fireEvent.click(screen.getByRole("button", { name: "Clear date" }));
    expect(onDateChange).toHaveBeenLastCalledWith();
  });
  it("maps module and outcome selections to real server filters", async () => {
    const action = vi.fn();
    const outcome = vi.fn();
    render(
      <PersonalActivityFilters
        locale={locale}
        onActionIdChange={action}
        onOutcomeChange={outcome}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /^Filter by action / }));
    fireEvent.click(await screen.findByRole("menuitemradio", { name: /All actions · Security/ }));
    fireEvent.click(screen.getByRole("button", { name: /^Filter by outcome / }));
    fireEvent.click(await screen.findByRole("menuitemradio", { name: "Failed" }));
    expect(action).toHaveBeenCalledWith("group:security");
    expect(activityFilterForSelection("group:security")).toEqual({ group: "security" });
    expect(activityFilterForSelection("revoke.ownsession")).toEqual({
      actionId: "revoke.ownsession",
    });
    expect(outcome).toHaveBeenCalledWith("failed");
  });
  it("makes browser reports honest and does not display arbitrary identifiers or codes", () => {
    render(
      <>
        <PersonalActivityList
          locale={locale}
          data={{ items: [report], total: 26, offset: 0, limit: 25 }}
          renderLink={(item) => activityActionLabel(item.actionId, locale)}
          onPageChange={() => {}}
        />
        <PersonalActivityDetail
          locale={locale}
          item={{ ...report, targetId: "secret-arbitrary-value", code: "secret arbitrary code" }}
        />
      </>,
    );
    expect(screen.getAllByText("Browser-reported preference change")).toHaveLength(2);
    expect(screen.getByText(/Reported by your browser/u)).toBeTruthy();
    expect(screen.queryByText("secret-arbitrary-value")).toBeNull();
    expect(screen.queryByText("request-test")).toBeNull();
    expect(screen.queryByText("secret arbitrary code")).toBeNull();
    expect(screen.getByText("Theme", { exact: false })).toBeTruthy();
  });
});
