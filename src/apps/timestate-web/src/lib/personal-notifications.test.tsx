import type { PersonalNotificationsProps } from "@timestate/module-notifications/client";

import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { getMessages } from "@timestate/feature-intl";
import { PersonalNotifications } from "@timestate/module-notifications/client";

const locale = "en-IN";
const date = "2026-12-29T00:00:00.000Z";
const unreadId = "00000000-0000-4000-8000-000000000001";
const readId = "00000000-0000-4000-8000-000000000002";
const messages = getMessages(locale);
const labels = messages.AuthPersonal;
const settings = messages.AuthNotifications;
function fixtures(overrides: Partial<PersonalNotificationsProps> = {}): PersonalNotificationsProps {
  return {
    locale,
    unreadCount: 1,
    status: "all",
    kind: "all",
    pending: false,
    onStatusChange: vi.fn(),
    onKindChange: vi.fn(),
    onRead: vi.fn(async () => null),
    onMarkUnread: vi.fn(async () => null),
    onReadAll: vi.fn(async () => null),
    onPageChange: vi.fn(),
    onRefresh: vi.fn(async () => null),
    data: {
      items: [
        {
          id: unreadId,
          kind: "upload.completed",
          message: "A synthetic upload finished",
          targetId: null,
          createdAt: date,
          readAt: null,
        },
        {
          id: readId,
          kind: "import.workflow",
          message: "A synthetic import completed",
          targetId: null,
          createdAt: date,
          readAt: date,
        },
      ],
      total: 2,
      offset: 0,
      limit: 25,
    },
    ...overrides,
  };
}
afterEach(cleanup);
describe("notification settings inbox", () => {
  it("omits duplicate identity when the host supplies the page header while retaining actions", async () => {
    const props = fixtures({ showPageIdentity: false });
    render(<PersonalNotifications {...props} />);
    expect(screen.queryByText(settings.inboxTitle)).toBeNull();
    expect(screen.queryByText(settings.inboxDescription)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: labels.markAllRead }));
    await waitFor(() => expect(props.onReadAll).toHaveBeenCalledTimes(1));
  });
  it("renders actual event kinds, statuses and owner-directed reversible actions", async () => {
    const props = fixtures();
    render(<PersonalNotifications {...props} />);
    const items = within(screen.getByRole("list", { name: labels.notifications })).getAllByRole(
      "listitem",
    );
    const [unread, read] = items;
    if (!(unread && read)) throw new Error("Missing notification rows");
    expect(within(unread).getByText(settings.uploadCompleted)).toBeTruthy();
    expect(within(read).getByText(settings.importWorkflow)).toBeTruthy();
    expect(within(unread).getByText(labels.unread)).toBeTruthy();
    expect(within(read).getByText(labels.read)).toBeTruthy();
    fireEvent.click(within(unread).getByRole("button", { name: labels.markRead }));
    await waitFor(() => expect(props.onRead).toHaveBeenCalledWith(unreadId));
    fireEvent.click(within(read).getByRole("button", { name: settings.markUnread }));
    await waitFor(() => expect(props.onMarkUnread).toHaveBeenCalledWith(readId));
    fireEvent.click(screen.getByRole("button", { name: labels.markAllRead }));
    await waitFor(() => expect(props.onReadAll).toHaveBeenCalledTimes(1));
    expect(screen.getByText(settings.inAppOnly)).toBeTruthy();
  });
  it("changes status and kind filters and offers accurate empty and pagination states", async () => {
    const props = fixtures();
    const { rerender } = render(<PersonalNotifications {...props} />);
    fireEvent.click(
      within(screen.getByRole("group", { name: settings.statusFilter })).getByRole("button", {
        name: settings.read,
      }),
    );
    expect(props.onStatusChange).toHaveBeenCalledWith("read");
    fireEvent.click(screen.getByRole("button", { name: new RegExp(`^${settings.typeFilter} `) }));
    fireEvent.click(await screen.findByRole("menuitemradio", { name: settings.importWorkflow }));
    expect(props.onKindChange).toHaveBeenCalledWith("import.workflow");
    rerender(
      <PersonalNotifications
        {...props}
        status="unread"
        data={{ items: [], total: 0, offset: 25, limit: 25 }}
      />,
    );
    expect(screen.getByText(settings.noMatching)).toBeTruthy();
    await waitFor(() => expect(props.onPageChange).toHaveBeenCalledWith(0));
  });
  it("reports a failed mutation and disables notification actions while pending", async () => {
    const props = fixtures({
      onRead: vi.fn(async () => {
        throw new Error("synthetic failure");
      }),
    });
    const { rerender } = render(<PersonalNotifications {...props} />);
    fireEvent.click(screen.getByRole("button", { name: labels.markRead }));
    expect((await screen.findByRole("alert")).textContent).toContain(settings.actionFailed);
    rerender(<PersonalNotifications {...props} pending />);
    for (const name of [labels.markRead, settings.markUnread, labels.markAllRead])
      expect((screen.getByRole("button", { name }) as HTMLButtonElement).disabled).toBe(true);
  });
});
