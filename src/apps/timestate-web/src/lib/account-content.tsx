import type { SupportedLocale } from "@timestate/feature-intl";
import type { SessionUser } from "@timestate/module-auth/client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "use-intl";

import {
  type SettingsLeafPath,
  ShellPageEmptyState,
  ShellSectionState,
  useSettingsDialog,
} from "@timestate/feature-shell-kit";
import {
  activityActionLabel,
  activityFilterForSelection,
  PersonalActivityDetail,
  PersonalActivityFilters,
  PersonalActivityHeatmap,
  PersonalActivityList,
  useActivityGet,
  useActivityList,
  useActivityStats,
} from "@timestate/module-activity/client";
import {
  PersonalAccountDeletion,
  PersonalConnectedAccounts,
  PersonalDeviceAccess,
  PersonalMcpApplications,
  PersonalMcpOverview,
  PersonalPrivacyData,
  PersonalProfile,
  PersonalSessions,
  PersonalSignInMethods,
  useAccountDeletion,
  useAccountDetailsExport,
  useAuthProviders,
  useCancelAccountDeletion,
  useConnectedAccounts,
  useDeviceAuthorizations,
  useMcpOverview,
  usePersonalBrowserAccess,
  usePersonalProfile,
  usePersonalSessions,
  useRequestAccountDeletion,
  useRevokeMcpAuthorization,
  useRevokeOtherPersonalSessions,
  useRevokePersonalSession,
  useStartSocialLink,
  useUnlinkSocialAccount,
  useUpdatePersonalProfile,
} from "@timestate/module-auth/client";
import {
  type NotificationKind,
  type NotificationStatus,
  PersonalNotifications,
  useNotificationList,
  useNotificationMarkAllRead,
  useNotificationMarkRead,
  useNotificationMarkUnread,
  useNotificationPreferences,
  useNotificationUnreadCount,
  useUpdateNotificationPreferences,
} from "@timestate/module-notifications/client";
import { settingsDialogItems } from "@timestate/packages-config/url-registry";
import { Button } from "@timestate/packages-ui/components/button";
import { Switch } from "@timestate/packages-ui/components/switch";

import { authScope } from "@/lib/auth-scope";

type AccountContentProps = { locale: string; session: SessionUser };
export function AccountProfileContent({ locale, session }: AccountContentProps) {
  const scope = authScope(locale as SupportedLocale, session.id);
  const input = { query: {}, params: {}, body: {} };
  const profile = usePersonalProfile(scope, input);
  const save = useUpdatePersonalProfile(scope);
  let state: "loading" | "error" | "empty" | "data" = "empty";
  if (profile.isPending) state = "loading";
  else if (profile.isError) state = "error";
  else if (profile.data) state = "data";
  return (
    <ShellSectionState state={state}>
      {profile.data && (
        <PersonalProfile
          profile={profile.data}
          locale={locale}
          pending={save.isPending}
          onSave={(name) => save.mutateAsync({ query: {}, params: {}, body: { name } })}
        />
      )}
    </ShellSectionState>
  );
}

export function AccountActivityListContent({
  locale,
  session,
  onActivity,
}: AccountContentProps & { onActivity?: (id: string) => void }) {
  const t = useTranslations("AuthSections");
  const [offset, setOffset] = useState(0);
  const [selection, setSelection] = useState<string | undefined>();
  const [outcome, setOutcome] = useState<"success" | "failed" | "error" | undefined>();
  const [day, setDay] = useState<string | undefined>();
  const [range] = useState(() => {
    const to = new Date();
    to.setUTCHours(23, 59, 59, 999);
    const from = new Date(to);
    from.setUTCHours(0, 0, 0, 0);
    from.setUTCDate(from.getUTCDate() - 90);
    return { from: from.toISOString(), to: to.toISOString() };
  });
  const scope = authScope(locale as SupportedLocale, session.id);
  const stats = useActivityStats(scope, {
    query: { ...range, bucket: "day" },
    params: {},
    body: {},
  });
  const query = useActivityList(scope, {
    query: {
      limit: 25,
      offset,
      ...activityFilterForSelection(selection),
      ...(outcome ? { outcome } : {}),
      ...(day ? { from: `${day}T00:00:00.000Z`, to: `${day}T23:59:59.999Z` } : {}),
    },
    params: {},
    body: {},
  });
  let state: "loading" | "error" | "empty" | "data" = "empty";
  if (query.isPending) state = "loading";
  else if (query.isError) state = "error";
  else if (query.data?.total) state = "data";
  return (
    <div className="grid gap-3 min-w-0">
      {stats.data && (
        <PersonalActivityHeatmap
          data={stats.data}
          locale={locale}
          selectedDate={day}
          onDateChange={(date) => {
            setDay(date);
            setOffset(0);
          }}
        />
      )}
      <PersonalActivityFilters
        locale={locale}
        actionId={selection}
        outcome={outcome}
        onActionIdChange={(value) => {
          setSelection(value);
          setOffset(0);
        }}
        onOutcomeChange={(value) => {
          setOutcome(value);
          setOffset(0);
        }}
        onRefresh={() => {
          void query.refetch();
          void stats.refetch();
        }}
        refreshing={query.isFetching || stats.isFetching}
      />
      <ShellSectionState
        state={state}
        empty={
          <ShellPageEmptyState
            title={t("activityEmptyTitle")}
            description={t("activityEmptyDescription")}
          />
        }
      >
        {query.data && (
          <PersonalActivityList
            data={query.data}
            locale={locale}
            onPageChange={setOffset}
            renderLink={(item) => (
              <Button
                type="button"
                variant="link"
                className="h-auto min-w-0 whitespace-normal break-words p-0 text-start"
                title={item.actionId}
                onClick={() => onActivity?.(item.id)}
              >
                {activityActionLabel(item.actionId, locale)}
              </Button>
            )}
          />
        )}
      </ShellSectionState>
    </div>
  );
}

export function AccountActivityDetailContent({
  locale,
  session,
  activityId,
}: AccountContentProps & { activityId: string }) {
  const query = useActivityGet(authScope(locale as SupportedLocale, session.id), {
    query: {},
    params: { id: activityId },
    body: {},
  });
  let state: "loading" | "error" | "empty" | "data" = "empty";
  if (query.isPending) state = "loading";
  else if (query.isError) state = "error";
  else if (query.data) state = "data";
  return (
    <ShellSectionState state={state}>
      {query.data && <PersonalActivityDetail item={query.data} locale={locale} />}
    </ShellSectionState>
  );
}

export function AccountNotificationsInboxContent({ locale, session }: AccountContentProps) {
  const t = useTranslations("AuthSections");
  const [offset, setOffset] = useState(0);
  const [status, setStatus] = useState<NotificationStatus>("all");
  const [kind, setKind] = useState<NotificationKind | "all">("all");
  const scope = authScope(locale as SupportedLocale, session.id);
  const query = useNotificationList(scope, {
    query: { limit: 25, offset, status, ...(kind !== "all" ? { kind } : {}) },
    params: {},
    body: {},
  });
  const count = useNotificationUnreadCount(scope, { query: {}, params: {}, body: {} });
  const mark = useNotificationMarkRead(scope),
    unread = useNotificationMarkUnread(scope),
    all = useNotificationMarkAllRead(scope);
  let state: "loading" | "error" | "empty" | "data" = "empty";
  if (query.isPending || count.isPending) state = "loading";
  else if (query.isError || count.isError) state = "error";
  else if (query.data && count.data) state = "data";
  return (
    <ShellSectionState state={state}>
      {query.data && count.data && (
        <PersonalNotifications
          data={query.data}
          empty={
            <ShellPageEmptyState
              title={t("notificationsEmptyTitle")}
              description={t("notificationsEmptyDescription")}
            />
          }
          unreadCount={count.data.count}
          status={status}
          kind={kind}
          onStatusChange={(value) => {
            setStatus(value);
            setOffset(0);
          }}
          onKindChange={(value) => {
            setKind(value);
            setOffset(0);
          }}
          pending={mark.isPending || unread.isPending || all.isPending}
          onRead={(id) => mark.mutateAsync({ query: {}, params: { id }, body: {} })}
          onMarkUnread={(id) => unread.mutateAsync({ query: {}, params: { id }, body: {} })}
          onReadAll={() => all.mutateAsync({ query: {}, params: {}, body: {} })}
          onPageChange={setOffset}
          locale={locale}
          refreshing={query.isFetching || count.isFetching}
          onRefresh={() => Promise.all([query.refetch(), count.refetch()])}
        />
      )}
    </ShellSectionState>
  );
}

export function AccountNotificationsContent({ locale, session }: AccountContentProps) {
  const t = useTranslations("AuthNotifications");
  const scope = authScope(locale as SupportedLocale, session.id);
  const query = useNotificationPreferences(scope, { query: {}, params: {}, body: {} });
  const update = useUpdateNotificationPreferences(scope);
  const [failed, setFailed] = useState(false);
  const options = [
    ["importResults", t("importResults"), t("importResultsDescription")],
    ["uploadResults", t("uploadResults"), t("uploadResultsDescription")],
    ["actionRequired", t("actionRequired"), t("actionRequiredDescription")],
  ] as const;
  let state: "loading" | "error" | "empty" | "data" = "empty";
  if (query.isPending) state = "loading";
  else if (query.isError) state = "error";
  else if (query.data) state = "data";
  return (
    <ShellSectionState state={state}>
      {query.data && (
        <div className="space-y-3">
          <div>
            <h3 className="font-medium text-sm">{t("preferencesTitle")}</h3>
            <p className="text-xs text-muted-foreground">{t("preferencesDescription")}</p>
          </div>
          <div className="divide-y rounded-lg border bg-background">
            {options.map(([key, title, description]) => (
              <div key={key} className="flex items-center gap-3 p-3">
                <div className="min-w-0 flex-1">
                  <p id={`notification-pref-${key}`} className="text-sm font-medium">
                    {title}
                  </p>
                  <p className="text-xs text-muted-foreground">{description}</p>
                </div>
                <Switch
                  aria-labelledby={`notification-pref-${key}`}
                  checked={query.data?.[key] ?? true}
                  disabled={update.isPending || query.isFetching}
                  onCheckedChange={(checked) => {
                    if (!query.data) return;
                    setFailed(false);
                    void update
                      .mutateAsync({
                        query: {},
                        params: {},
                        body: { ...query.data, [key]: checked },
                      })
                      .catch(() => setFailed(true));
                  }}
                />
              </div>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">{t("inAppOnly")}</p>
          {failed && (
            <p role="alert" className="text-xs text-destructive">
              {t("actionFailed")}
            </p>
          )}
        </div>
      )}
    </ShellSectionState>
  );
}

export function AccountSessionsContent({ locale, session }: AccountContentProps) {
  const scope = authScope(locale as SupportedLocale, session.id);
  const query = usePersonalSessions(scope, { query: {}, params: {}, body: {} });
  const revoke = useRevokePersonalSession(scope);
  const revokeOthers = useRevokeOtherPersonalSessions(scope);
  let state: "loading" | "error" | "empty" | "data" = "empty";
  if (query.isPending) state = "loading";
  else if (query.isError) state = "error";
  else if (query.data) state = "data";
  return (
    <ShellSectionState state={state}>
      {query.data && (
        <PersonalSessions
          sessions={query.data}
          locale={locale}
          pending={revoke.isPending || revokeOthers.isPending}
          onRevoke={(id) => revoke.mutateAsync({ query: {}, params: { id }, body: {} })}
          onRevokeOthers={() => revokeOthers.mutateAsync({ query: {}, params: {}, body: {} })}
        />
      )}
    </ShellSectionState>
  );
}

const emptyInput = { query: {}, params: {}, body: {} };
function dataState(query: { isPending: boolean; isError: boolean; data: unknown }) {
  if (query.isPending) return "loading" as const;
  if (query.isError) return "error" as const;
  return query.data !== undefined && query.data !== null ? ("data" as const) : ("empty" as const);
}
export function AccountPasswordContent({ locale }: AccountContentProps) {
  const query = useAuthProviders(authScope(locale as SupportedLocale), emptyInput);
  return (
    <ShellSectionState state={dataState(query)}>
      {query.data && <PersonalSignInMethods locale={locale} availability={query.data} />}
    </ShellSectionState>
  );
}
export const accountLinkReturnKey = "timestate:account-link-return";
export function AccountConnectedContent({ locale, session }: AccountContentProps) {
  const scope = authScope(locale as SupportedLocale, session.id);
  const query = useConnectedAccounts(scope, emptyInput);
  const availability = useAuthProviders(authScope(locale as SupportedLocale), emptyInput);
  const start = useStartSocialLink(scope);
  const unlink = useUnlinkSocialAccount(scope);
  async function link(provider: "google" | "github") {
    const result = await start.mutateAsync({
      query: {},
      params: {},
      body: { provider, locale: locale as SupportedLocale, returnTo: window.location.pathname },
    });
    if (!result.data?.url) throw Error("Provider authorization unavailable");
    const url = new URL(result.data.url);
    if (
      url.protocol !== "https:" ||
      url.hostname !== (provider === "google" ? "accounts.google.com" : "github.com") ||
      url.username ||
      url.password ||
      url.port
    )
      throw Error("Invalid provider authorization URL");
    try {
      sessionStorage.setItem(
        accountLinkReturnKey,
        JSON.stringify({ actor: session.id, expires: Date.now() + 10 * 60_000 }),
      );
    } catch {
      /* Account list still works if sessionStorage is blocked. */
    }
    window.location.assign(url.href);
  }
  return (
    <ShellSectionState state={dataState(query)}>
      {query.data && (
        <PersonalConnectedAccounts
          locale={locale}
          accounts={query.data}
          {...(availability.data ? { availability: availability.data } : {})}
          pending={start.isPending || unlink.isPending}
          onLink={link}
          onUnlink={async (provider) => {
            await unlink.mutateAsync({ query: {}, params: { provider }, body: {} });
          }}
        />
      )}
    </ShellSectionState>
  );
}
export function AccountDeviceContent({ locale, session }: AccountContentProps) {
  const scope = authScope(locale as SupportedLocale, session.id);
  const query = usePersonalBrowserAccess(scope, emptyInput);
  const revoke = useRevokeOtherPersonalSessions(scope);
  const select = useSettingsDialog((state) => state.selectSettings);
  return (
    <ShellSectionState state={dataState(query)}>
      {query.data && (
        <PersonalDeviceAccess
          locale={locale}
          sessionCount={query.data.sessionCount}
          otherSessionCount={query.data.otherSessionCount}
          pending={revoke.isPending}
          onRevokeOthers={async () => {
            await revoke.mutateAsync(emptyInput);
          }}
          onSessions={() => select("sessions")}
          onMcp={() => select("mcpApplications")}
        />
      )}
    </ShellSectionState>
  );
}
export function AccountMcpOverviewContent({ locale, session }: AccountContentProps) {
  const query = useMcpOverview(authScope(locale as SupportedLocale, session.id), emptyInput);
  return (
    <ShellSectionState state={dataState(query)}>
      {query.data && <PersonalMcpOverview locale={locale} overview={query.data} />}
    </ShellSectionState>
  );
}
export function AccountMcpApplicationsContent({ locale, session }: AccountContentProps) {
  const scope = authScope(locale as SupportedLocale, session.id);
  const query = useDeviceAuthorizations(scope, emptyInput);
  const revoke = useRevokeMcpAuthorization(scope);
  return (
    <ShellSectionState state={dataState(query)}>
      {query.data && (
        <PersonalMcpApplications
          locale={locale}
          grants={query.data}
          pending={revoke.isPending}
          onRevoke={async (id) => {
            await revoke.mutateAsync({ query: {}, params: { id }, body: {} });
          }}
        />
      )}
    </ShellSectionState>
  );
}
export function AccountPrivacyContent({ locale, session }: AccountContentProps) {
  const t = useTranslations("AuthSecurity");
  const scope = authScope(locale as SupportedLocale, session.id);
  const query = useDeviceAuthorizations(scope, emptyInput);
  const exporter = useAccountDetailsExport(scope);
  const mounted = useRef(false);
  const busy = useRef(false);
  const [error, setError] = useState(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  async function requestExport() {
    if (busy.current) return;
    busy.current = true;
    setError(false);
    try {
      const data = await exporter.mutateAsync();
      if (!mounted.current) return;
      if (!data || data.profile.id !== session.id) throw Error("Invalid own account export");
      const url = URL.createObjectURL(
        new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
      );
      const link = document.createElement("a");
      link.download = `timestate-account-details-${new Date().toISOString().slice(0, 10)}.json`;
      link.href = url;
      document.body.append(link);
      try {
        link.click();
      } finally {
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    } catch {
      if (mounted.current) setError(true);
    } finally {
      busy.current = false;
      exporter.reset();
    }
  }
  return (
    <div className="grid gap-2">
      <PersonalPrivacyData
        locale={locale}
        {...(query.data ? { consentCount: query.data.length } : {})}
        onExport={() => void requestExport()}
        exportPending={exporter.isPending}
      />
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {t("exportError")}
        </p>
      )}
    </div>
  );
}

export function AccountDeletionContent({ locale, session }: AccountContentProps) {
  const scope = authScope(locale as SupportedLocale, session.id);
  const query = useAccountDeletion(scope);
  const request = useRequestAccountDeletion(scope),
    cancel = useCancelAccountDeletion(scope);
  return (
    <ShellSectionState state={dataState(query)}>
      {query.data && (
        <PersonalAccountDeletion
          locale={locale}
          data={query.data}
          pending={request.isPending || cancel.isPending}
          onRequest={(confirmation) =>
            request.mutateAsync({ query: {}, params: {}, body: { confirmation } })
          }
          onCancel={(id) => cancel.mutateAsync({ query: {}, params: { id }, body: {} })}
        />
      )}
    </ShellSectionState>
  );
}

/** Reuses the same query/mutation orchestration as the direct owner-scoped pages. */
export function AccountDialogContent({
  page,
  locale,
  session,
  activityId,
  onActivity,
  onActivityBack,
}: AccountContentProps & {
  page: SettingsLeafPath;
  activityId: string | undefined;
  onActivity: (id: string) => void;
  onActivityBack: () => void;
}) {
  const t = useTranslations();
  const props = { locale, session };
  if (page === settingsDialogItems.profile.id) return <AccountProfileContent {...props} />;
  if (page === settingsDialogItems.accountDeletion.id) return <AccountDeletionContent {...props} />;
  if (page === settingsDialogItems.accountActivity.id)
    return (
      <div className="grid min-w-0 gap-3">
        {activityId ? (
          <>
            <Button type="button" variant="outline" size="sm" onClick={onActivityBack}>
              {t("Shell.goBack")}
            </Button>
            <AccountActivityDetailContent {...props} activityId={activityId} />
          </>
        ) : (
          <AccountActivityListContent {...props} onActivity={onActivity} />
        )}
      </div>
    );
  if (page === settingsDialogItems.notifications.id)
    return <AccountNotificationsContent {...props} />;
  if (page === settingsDialogItems.sessions.id) return <AccountSessionsContent {...props} />;
  if (page === settingsDialogItems.password.id) return <AccountPasswordContent {...props} />;
  if (page === settingsDialogItems.connectedAccounts.id)
    return <AccountConnectedContent {...props} />;
  if (page === settingsDialogItems.deviceAuthorization.id)
    return <AccountDeviceContent {...props} />;
  if (page === settingsDialogItems.mcpOverview.id) return <AccountMcpOverviewContent {...props} />;
  if (page === settingsDialogItems.mcpApplications.id)
    return <AccountMcpApplicationsContent {...props} />;
  if (page === settingsDialogItems.privacyData.id) return <AccountPrivacyContent {...props} />;
  return (
    <ShellPageEmptyState
      title={t("AuthSections.comingSoon")}
      description={t("AuthSections.comingSoonDescription")}
    />
  );
}
