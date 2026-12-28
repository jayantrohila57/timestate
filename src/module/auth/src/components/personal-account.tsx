import type { personalProfile, personalSessions } from "../schema/auth.personal.schema.js";

import { type ReactNode, useState } from "react";
import { z } from "zod";

import { ActionKit } from "@timestate/feature-action-kit";
import { PasswordField, TextField } from "@timestate/feature-field-kit";
import { FormKit } from "@timestate/feature-form-kit";
import { FormBody, FormFooter, FormSection, FormShell } from "@timestate/feature-form-kit/layout";
import { getMessages } from "@timestate/feature-intl";
import { Avatar, AvatarFallback } from "@timestate/packages-ui/components/avatar";
import { Badge } from "@timestate/packages-ui/components/badge";
import { Card, CardHeader, CardPanel } from "@timestate/packages-ui/components/card";
import { DataDetails } from "@timestate/packages-ui/components/data-panel";

type Profile = z.infer<typeof personalProfile>;
function ProfileIdentity({
  profile,
  locale,
  action,
}: {
  profile: Profile;
  locale: string;
  action?: ReactNode;
}) {
  const labels = getMessages(locale).AuthPersonal;
  const initials =
    profile.name
      .trim()
      .split(/\s+/u)
      .slice(0, 2)
      .map((part) => Array.from(part)[0] ?? "")
      .join("")
      .toLocaleUpperCase(locale) ||
    Array.from(profile.email)[0]?.toLocaleUpperCase(locale) ||
    "?";
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-3">
      <Avatar className="size-12 rounded-lg" aria-hidden>
        <AvatarFallback className="bg-primary text-primary-foreground text-base">
          {initials}
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold" title={profile.name}>
          {profile.name}
        </p>
        <p className="break-all text-xs text-muted-foreground">{profile.email}</p>
        <Badge className="mt-1" variant={profile.emailVerified ? "success" : "warning"}>
          {profile.emailVerified ? labels.verified : labels.unverified}
        </Badge>
      </div>
      {action && (
        <div className="text-xs font-medium underline-offset-4 [&_a:hover]:underline">{action}</div>
      )}
    </div>
  );
}
export function PersonalOverview({
  profile,
  locale,
  roles,
  profileLink,
}: {
  profile: Profile;
  locale: string;
  roles: readonly string[];
  profileLink: ReactNode;
}) {
  const labels = getMessages(locale).AuthPersonal;
  return (
    <FormShell className="w-full max-w-3xl">
      <Card className="rounded-lg">
        <CardHeader className="p-4">
          <ProfileIdentity profile={profile} locale={locale} action={profileLink} />
        </CardHeader>
        <CardPanel className="border-t p-0">
          <DataDetails
            entries={[
              { label: labels.email, value: profile.email },
              {
                label: labels.verification,
                value: profile.emailVerified ? labels.verified : labels.unverified,
              },
              {
                label: labels.created,
                value: new Date(profile.createdAt).toLocaleDateString(locale),
              },
              {
                label: getMessages(locale).AuthSections.permissions,
                value: (
                  <div className="flex flex-wrap gap-1">
                    {roles.map((role) => (
                      <Badge key={role} variant="outline">
                        {role}
                      </Badge>
                    ))}
                  </div>
                ),
              },
            ]}
          />
        </CardPanel>
      </Card>
    </FormShell>
  );
}
export function PersonalPermissions({
  locale,
  roles,
}: {
  locale: string;
  roles: readonly string[];
}) {
  const labels = getMessages(locale).AuthSections;
  return (
    <FormShell className="w-full max-w-3xl">
      <Card className="rounded-lg p-4">
        <FormSection title={labels.permissions} description={labels.permissionsDescription}>
          <div className="flex flex-wrap gap-2">
            {roles.map((role) => (
              <Badge key={role} variant="outline">
                {role}
              </Badge>
            ))}
          </div>
        </FormSection>
      </Card>
    </FormShell>
  );
}

export function PersonalProfile({
  profile,
  pending,
  onSave,
  locale,
}: {
  profile: z.infer<typeof personalProfile>;
  pending: boolean;
  onSave: (name: string) => Promise<unknown>;
  locale: string;
}) {
  const labels = getMessages(locale).AuthPersonal;
  const schema = z.object({ name: z.string().trim().min(1).max(100) });
  return (
    <FormShell className="w-full max-w-3xl">
      <Card className="rounded-lg">
        <CardHeader className="p-4">
          <ProfileIdentity profile={profile} locale={locale} />
        </CardHeader>
        <CardPanel className="border-t p-4">
          <FormKit
            key={profile.name}
            schema={schema}
            defaultValues={{ name: profile.name }}
            isPending={pending}
            lang={locale}
            onSubmit={async ({ name }) => {
              await onSave(name);
            }}
          >
            {({ control }) => (
              <>
                <FormBody>
                  <FormSection title={labels.profile} description={labels.profileDescription}>
                    <FormKit.Field
                      name="name"
                      control={control}
                      render={({ field, fieldState }) => (
                        <TextField
                          {...FormKit.bindField({ field, fieldState }, pending)}
                          id="profile-name"
                          label={labels.displayName}
                          required
                          locale={locale}
                        />
                      )}
                    />

                    <DataDetails
                      entries={[
                        { label: labels.email, value: profile.email },
                        {
                          label: labels.verification,
                          value: (
                            <Badge variant={profile.emailVerified ? "success" : "warning"}>
                              {profile.emailVerified ? labels.verified : labels.unverified}
                            </Badge>
                          ),
                        },
                        {
                          label: labels.created,
                          value: new Date(profile.createdAt).toLocaleDateString(locale),
                        },
                      ]}
                    />
                  </FormSection>
                </FormBody>
                <FormFooter className="mt-4 border-t pt-3">
                  <FormKit.Reset />
                  <FormKit.Submit>{labels.save}</FormKit.Submit>
                </FormFooter>
              </>
            )}
          </FormKit>
        </CardPanel>
      </Card>
    </FormShell>
  );
}

export function PersonalSessions({
  sessions,
  pending,
  onRevoke,
  onRevokeOthers,
  locale,
}: {
  sessions: z.infer<typeof personalSessions>;
  pending: boolean;
  onRevoke: (id: string) => Promise<unknown>;
  onRevokeOthers: () => Promise<unknown>;
  locale: string;
}) {
  const labels = getMessages(locale).AuthPersonal;
  const securityLabels = getMessages(locale).AuthSections;
  return (
    <FormShell className="w-full max-w-3xl">
      <Card className="rounded-lg p-4">
        <FormSection
          title={labels.sessions}
          description={labels.sessionsDescription}
          actions={
            sessions.some((session) => !session.current) && (
              <ActionKit.SignOutButton
                action={{
                  label: securityLabels.revokeOthers,
                  disabled: pending,
                  destructive: true,
                  confirmation: {
                    title: securityLabels.revokeOthers,
                    description: securityLabels.revokeOthersDescription,
                    confirmLabel: labels.signOut,
                  },
                  onAction: async () => {
                    await onRevokeOthers();
                  },
                }}
              />
            )
          }
        >
          {sessions.length === 0 ? (
            <p className="text-sm text-muted-foreground">{labels.noSessions}</p>
          ) : (
            <ul className="divide-y">
              {sessions.map((item) => (
                <li
                  className="flex flex-wrap items-center justify-between gap-3 py-3"
                  key={item.id}
                >
                  <div className="min-w-0 space-y-1">
                    <p className="flex flex-wrap items-center gap-2 text-xs font-medium">
                      <span
                        className="max-w-[min(100%,28rem)] truncate"
                        title={item.userAgent ?? labels.unknownDevice}
                      >
                        {item.userAgent ?? labels.unknownDevice}
                      </span>
                      {item.current && <Badge variant="success">{labels.currentSession}</Badge>}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {item.ipAddress ?? labels.unknownIp} · {labels.lastActive}{" "}
                      {new Date(item.updatedAt).toLocaleString(locale)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {labels.expires} {new Date(item.expiresAt).toLocaleString(locale)}
                    </p>
                  </div>
                  {!item.current && (
                    <ActionKit.SignOutButton
                      action={{
                        label: labels.signOutDevice,
                        disabled: pending,
                        destructive: true,
                        confirmation: {
                          title: labels.signOutTitle,
                          description: labels.signOutDescription,
                          confirmLabel: labels.signOut,
                        },
                        onAction: async () => {
                          await onRevoke(item.id);
                        },
                      }}
                    />
                  )}
                </li>
              ))}
            </ul>
          )}
        </FormSection>
      </Card>
    </FormShell>
  );
}

export function PersonalPassword({
  locale,
  pending,
  onSave,
}: {
  locale: string;
  pending: boolean;
  onSave: (value: { currentPassword: string; newPassword: string }) => Promise<unknown>;
}) {
  const labels = getMessages(locale).AuthSections;
  const [revision, setRevision] = useState(0);
  const schema = z
    .object({
      currentPassword: z.string().min(1).max(128),
      newPassword: z.string().min(8).max(128),
      confirmPassword: z.string(),
    })
    .refine((v) => v.confirmPassword === v.newPassword, {
      path: ["confirmPassword"],
      message: labels.passwordMismatch,
    })
    .refine((v) => v.currentPassword !== v.newPassword, {
      path: ["newPassword"],
      message: labels.passwordMustDiffer,
    });
  const fields = [
    { name: "currentPassword", label: labels.currentPassword, autoComplete: "current-password" },
    { name: "newPassword", label: labels.newPassword, autoComplete: "new-password" },
    { name: "confirmPassword", label: labels.confirmPassword, autoComplete: "new-password" },
  ] as const;
  return (
    <FormShell className="w-full max-w-3xl">
      <Card className="rounded-lg p-4">
        <FormKit
          key={revision}
          schema={schema}
          defaultValues={{ currentPassword: "", newPassword: "", confirmPassword: "" }}
          isPending={pending}
          lang={locale}
          onSubmit={async ({ currentPassword, newPassword }) => {
            await onSave({ currentPassword, newPassword });
            setRevision((v) => v + 1);
          }}
        >
          {({ control }) => (
            <>
              <FormBody>
                <FormSection
                  title={labels.changePassword}
                  description={labels.passwordChangeDescription}
                >
                  {fields.map((field) => (
                    <FormKit.Field
                      key={field.name}
                      name={field.name}
                      control={control}
                      render={({ field: bound, fieldState }) => (
                        <PasswordField
                          {...FormKit.bindField({ field: bound, fieldState }, pending)}
                          label={field.label}
                          id={field.name}
                          autoComplete={field.autoComplete}
                          locale={locale}
                          required
                        />
                      )}
                    />
                  ))}
                </FormSection>
              </FormBody>
              <FormFooter className="mt-4 border-t pt-3">
                <FormKit.Reset />
                <FormKit.Submit>{labels.changePassword}</FormKit.Submit>
              </FormFooter>
            </>
          )}
        </FormKit>
      </Card>
    </FormShell>
  );
}
