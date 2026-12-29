import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { getMessages } from "@timestate/feature-intl";
import {
  PersonalConnectedAccounts,
  PersonalMcpApplications,
  PersonalPrivacyData,
  PersonalSessions,
} from "@timestate/module-auth/client";

const locale = "en-IN";
const labels = getMessages(locale).AuthPersonal;
const sections = getMessages(locale).AuthSections;
const dates = {
  createdAt: "2026-12-28T00:00:00.000Z",
  updatedAt: "2026-12-29T00:00:00.000Z",
  expiresAt: "2027-01-28T00:00:00.000Z",
};
const sessions = [
  { id: "other", current: false, userAgent: null, ipAddress: null, ...dates },
  {
    id: "current",
    current: true,
    userAgent: "Mozilla/5.0 Chrome/140.0 Safari/537.36",
    ipAddress: "192.0.2.1",
    ...dates,
  },
];
afterEach(cleanup);
describe("personal security and privacy", () => {
  it("distinguishes active browser sessions from device authorization and revokes only the selected other session after confirmation", async () => {
    const revoke = vi.fn(async () => {});
    const revokeOthers = vi.fn(async () => {});
    render(
      <PersonalSessions
        sessions={sessions}
        locale={locale}
        pending={false}
        onRevoke={revoke}
        onRevokeOthers={revokeOthers}
      />,
    );
    const sessionList = screen.getByRole("list", { name: labels.sessions });
    const [current, other] = within(sessionList).getAllByRole("listitem");
    if (!(current && other)) throw new Error("Expected both sessions");
    expect(within(current).getByText(labels.currentSession)).toBeTruthy();
    expect(within(current).getByText("Chrome")).toBeTruthy();
    expect(within(current).queryByRole("button")).toBeNull();
    expect(within(other).getByText(labels.unknownDevice)).toBeTruthy();
    expect(screen.queryByText(sections.deviceAuthorization)).toBeNull();
    fireEvent.click(within(other).getByRole("button", { name: labels.signOutDevice }));
    expect(revoke).not.toHaveBeenCalled();
    fireEvent.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", { name: labels.signOut }),
    );
    await waitFor(() => expect(revoke).toHaveBeenCalledWith("other"));
    expect(revokeOthers).not.toHaveBeenCalled();
  });
  it("disables session mutations while pending and offers no revoke control for empty lists", () => {
    const props = { locale, pending: true, onRevoke: vi.fn(), onRevokeOthers: vi.fn() };
    const { rerender } = render(<PersonalSessions {...props} sessions={sessions} />);
    expect(
      (screen.getByRole("button", { name: labels.signOutDevice }) as HTMLButtonElement).disabled,
    ).toBe(true);
    expect(
      (screen.getByRole("button", { name: sections.revokeOthers }) as HTMLButtonElement).disabled,
    ).toBe(true);
    rerender(<PersonalSessions {...props} sessions={[]} />);
    expect(screen.getByText(labels.noSessions)).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
  });
  it("labels each privacy capability unavailable without exposing fake controls in RTL", () => {
    const rtl = getMessages("ur-IN").AuthSections;
    render(
      <div dir="rtl">
        <PersonalPrivacyData locale="ur-IN" />
      </div>,
    );
    for (const title of [rtl.consents, rtl.legalAcceptance, rtl.dataExport]) {
      expect(
        within(screen.getByRole("region", { name: title })).getByText(rtl.comingSoon),
      ).toBeTruthy();
    }
    expect(screen.queryByRole("button")).toBeNull();
  });
  it("shows recorded MCP authorizations and requests a limited details export only on click", () => {
    const exportDetails = vi.fn();
    const { rerender } = render(
      <PersonalPrivacyData locale={locale} consentCount={0} onExport={exportDetails} />,
    );
    const consents = screen.getByRole("region", { name: sections.mcpConsents });
    expect(within(consents).getByText("0")).toBeTruthy();
    expect(within(consents).getByText(sections.mcpConsentsDescription)).toBeTruthy();
    expect(screen.getByText(sections.exportAccountDetailsDescription)).toBeTruthy();
    expect(exportDetails).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: sections.exportAccountDetails }));
    expect(exportDetails).toHaveBeenCalledOnce();
    rerender(
      <PersonalPrivacyData
        locale={locale}
        consentCount={1}
        onExport={exportDetails}
        exportPending
      />,
    );
    expect(
      (
        screen.getByRole("button", {
          name: sections.exportAccountDetailsPending,
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(true);
    expect(screen.getByText(sections.comingSoon)).toBeTruthy();
  });
});

describe("connected account and MCP management confirmation", () => {
  const security = getMessages(locale).AuthSecurity;
  const accounts = [
    { provider: "google" as const, connectedAt: dates.createdAt, updatedAt: dates.updatedAt },
    { provider: "github" as const, connectedAt: dates.createdAt, updatedAt: dates.updatedAt },
  ];
  it("starts no connection change without user action and confirms disconnect", async () => {
    const onLink = vi.fn(async () => {}),
      onUnlink = vi.fn(async () => {});
    render(
      <PersonalConnectedAccounts
        accounts={accounts}
        locale={locale}
        availability={{ google: true, github: true, magicLink: false }}
        onLink={onLink}
        onUnlink={onUnlink}
      />,
    );
    const row = screen
      .getByRole("list", { name: sections.connectedAccounts })
      .querySelectorAll("li")[0];
    if (!row) throw Error("Expected Google row");
    fireEvent.click(within(row).getByRole("button", { name: security.disconnect }));
    const confirm = await screen.findByRole("alertdialog", { name: security.disconnectTitle });
    expect(onUnlink).not.toHaveBeenCalled();
    fireEvent.click(within(confirm).getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(onUnlink).not.toHaveBeenCalled();
    expect(onLink).not.toHaveBeenCalled();
  });
  it("revokes only the selected MCP authorization after confirmation", async () => {
    const onRevoke = vi.fn(async () => {});
    render(
      <PersonalMcpApplications
        locale={locale}
        grants={[
          {
            id: "synthetic-consent",
            name: "Synthetic MCP client",
            status: "approved",
            scopes: ["mcp:read"],
            createdAt: dates.createdAt,
            updatedAt: dates.updatedAt,
            lastUsedAt: null,
            expiresAt: null,
          },
        ]}
        onRevoke={onRevoke}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: security.revokeAuthorization }));
    const confirm = await screen.findByRole("alertdialog", {
      name: security.revokeAuthorizationTitle,
    });
    expect(onRevoke).not.toHaveBeenCalled();
    fireEvent.click(within(confirm).getByRole("button", { name: security.revokeAuthorization }));
    await waitFor(() => expect(onRevoke).toHaveBeenCalledExactlyOnceWith("synthetic-consent"));
  });
});
