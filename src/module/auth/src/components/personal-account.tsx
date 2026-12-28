import type { personalProfile, personalSessions } from "../schema/auth.personal.schema.js";

import { z } from "zod";

import { ActionKit } from "@timestate/feature-action-kit";
import { TextField } from "@timestate/feature-field-kit";
import { FormKit } from "@timestate/feature-form-kit";
import { FormBody, FormFooter, FormSection, FormShell } from "@timestate/feature-form-kit/layout";
import { getMessages } from "@timestate/feature-intl";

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
    <FormShell className="w-full max-w-2xl">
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
                <dl className="grid gap-2 text-sm">
                  <div>
                    <dt className="text-muted-foreground">{labels.email}</dt>
                    <dd>{profile.email}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">{labels.verification}</dt>
                    <dd>{profile.emailVerified ? labels.verified : labels.unverified}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">{labels.created}</dt>
                    <dd>{new Date(profile.createdAt).toLocaleDateString(locale)}</dd>
                  </div>
                </dl>
              </FormSection>
            </FormBody>
            <FormFooter>
              <FormKit.Reset />
              <FormKit.Submit>{labels.save}</FormKit.Submit>
            </FormFooter>
          </>
        )}
      </FormKit>
    </FormShell>
  );
}

export function PersonalSessions({
  sessions,
  pending,
  onRevoke,
  locale,
}: {
  sessions: z.infer<typeof personalSessions>;
  pending: boolean;
  onRevoke: (id: string) => Promise<unknown>;
  locale: string;
}) {
  const labels = getMessages(locale).AuthPersonal;
  return (
    <FormSection title={labels.sessions} description={labels.sessionsDescription}>
      {sessions.length === 0 ? (
        <p className="text-sm text-muted-foreground">{labels.noSessions}</p>
      ) : (
        <ul className="divide-y">
          {sessions.map((item) => (
            <li className="flex flex-wrap items-center justify-between gap-3 py-3" key={item.id}>
              <div className="min-w-0 space-y-1">
                <p className="break-all text-sm font-medium">
                  {item.userAgent ?? labels.unknownDevice}
                </p>
                <p className="text-xs text-muted-foreground">
                  {item.ipAddress ?? labels.unknownIp} · {labels.lastActive}{" "}
                  {new Date(item.updatedAt).toLocaleString(locale)}
                </p>
                <p className="text-xs">
                  {item.current
                    ? labels.currentSession
                    : `${labels.expires} ${new Date(item.expiresAt).toLocaleDateString(locale)}`}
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
  );
}
