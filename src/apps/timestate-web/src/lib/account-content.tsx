import type { SupportedLocale } from "@timestate/feature-intl";
import type { SessionUser } from "@timestate/module-auth/client";

import { useState } from "react";
import { useTranslations } from "use-intl";

import { getMessages } from "@timestate/feature-intl";
import {
  type SettingsLeafPath,
  ShellPageEmptyState,
  ShellSectionState,
} from "@timestate/feature-shell-kit";
import {
  PersonalActivityDetail,
  PersonalActivityList,
  useActivityGet,
  useActivityList,
} from "@timestate/module-activity/client";
import {
  PersonalPassword,
  PersonalPrivacyData,
  PersonalProfile,
  PersonalSessions,
  useChangePersonalPassword,
  usePersonalProfile,
  usePersonalSessions,
  useRevokeOtherPersonalSessions,
  useRevokePersonalSession,
  useUpdatePersonalProfile,
} from "@timestate/module-auth/client";
import {
  PersonalNotifications,
  useNotificationList,
  useNotificationMarkAllRead,
  useNotificationMarkRead,
  useNotificationUnreadCount,
} from "@timestate/module-notifications/client";
import { settingsDialogItems } from "@timestate/packages-config/url-registry";
import { Button } from "@timestate/packages-ui/components/button";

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
  const query = useActivityList(authScope(locale as SupportedLocale, session.id), {
    query: { limit: 25, offset },
    params: {},
    body: {},
  });
  let state: "loading" | "error" | "empty" | "data" = "empty";
  if (query.isPending) state = "loading";
  else if (query.isError) state = "error";
  else if (query.data?.total) state = "data";
  return (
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
              {item.actionId}
            </Button>
          )}
        />
      )}
    </ShellSectionState>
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

export function AccountNotificationsContent({ locale, session }: AccountContentProps) {
  const t = useTranslations("AuthSections");
  const [offset, setOffset] = useState(0),
    [unread, setUnread] = useState(false);
  const scope = authScope(locale as SupportedLocale, session.id);
  const query = useNotificationList(scope, {
    query: { limit: 25, offset, ...(unread ? { unread: "true" as const } : {}) },
    params: {},
    body: {},
  });
  const count = useNotificationUnreadCount(scope, { query: {}, params: {}, body: {} });
  const mark = useNotificationMarkRead(scope),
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
          unreadOnly={unread}
          onUnreadOnly={(value) => {
            setUnread(value);
            setOffset(0);
          }}
          pending={mark.isPending || all.isPending}
          onRead={(id) => mark.mutateAsync({ query: {}, params: { id }, body: {} })}
          onReadAll={() => all.mutateAsync({ query: {}, params: {}, body: {} })}
          onPageChange={setOffset}
          locale={locale}
        />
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

export function AccountPasswordContent({ locale, session }: AccountContentProps) {
  const labels = getMessages(locale).AuthSections;
  const mutation = useChangePersonalPassword({
    ...authScope(locale as SupportedLocale, session.id),
    mutationFeedback: {
      pending: labels.changePassword,
      success: labels.passwordChanged,
      failure: (reason) =>
        reason instanceof Error ? reason.message : "Unable to change password.",
    },
  });

  return (
    <PersonalPassword
      locale={locale}
      pending={mutation.isPending}
      onSave={async (body) => {
        try {
          await mutation.mutateAsync({ query: {}, params: {}, body });
        } finally {
          mutation.reset();
        }
      }}
    />
  );
}

export function AccountConnectedContent() {
  const t = useTranslations("AuthSections");
  return (
    <ShellPageEmptyState
      title={t("deferredTitle")}
      description={`${t("connectedAccountsDescription")} ${t("deferredDescription")}`}
    />
  );
}

export function AccountDeviceContent() {
  const t = useTranslations("AuthSections");
  return (
    <ShellPageEmptyState
      title={t("deferredTitle")}
      description={`${t("deviceAuthorizationDescription")} ${t("deferredDescription")}`}
    />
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
  if (page === settingsDialogItems.privacyData.id) return <PersonalPrivacyData locale={locale} />;
  return (
    <ShellPageEmptyState
      title={t("AuthSections.comingSoon")}
      description={t("AuthSections.comingSoonDescription")}
    />
  );
}
