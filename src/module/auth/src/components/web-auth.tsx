import type { ReactNode } from "react";

import { z } from "zod";

import { TextField } from "@timestate/feature-field-kit";
import { FormKit } from "@timestate/feature-form-kit";
import {
  FormBody,
  FormFooter,
  FormHeader,
  FormSection,
  FormShell,
} from "@timestate/feature-form-kit/layout";
import { Button } from "@timestate/packages-ui/components/button";

import { SocialAuthButtons, type SocialAuthLabels } from "./social-auth.js";

/** Retained for legacy test/client contracts; not rendered by passwordless Web. */
export type AuthCredentials = { email: string; password: string };
export type SignUpInput = AuthCredentials & { name: string };
export type SessionUser = { readonly id: string; readonly roles: readonly string[] };
export type MagicLinkCredentials = { email: string; name?: string };
type WebAuthProps = {
  mode: "sign-in" | "sign-up";
  title: string;
  description: string;
  socialLabels: SocialAuthLabels;
  sectionLabel: string;
  emailLabel: string;
  nameLabel: string;
  submitLabel: string;
  submittingLabel: string;
  footerLabel: string;
  renderFooterLink: (linkProps: { className: string }) => ReactNode;
  pending: boolean;
  feedback: string | null;
  success: string | null;
  emailAvailable: boolean;
  emailUnavailable: string;
  providers: { google: boolean; github: boolean };
  validation: { email: string; name: string };
  locale: string;
  onSubmit: (input: MagicLinkCredentials) => void | Promise<void>;
  onProvider: (provider: "google" | "github") => void | Promise<void>;
};
export function WebAuthForm(props: WebAuthProps) {
  const creating = props.mode === "sign-up";
  const schema = z.object({
    name: creating ? z.string().trim().min(1, props.validation.name).max(100) : z.string(),
    email: z
      .string()
      .trim()
      .pipe(z.email({ error: props.validation.email })),
  });
  return (
    <FormShell className="mx-auto w-full max-w-md gap-4">
      <FormHeader heading="h1" title={props.title} description={props.description} />
      <FormKit
        key={props.mode}
        schema={schema}
        defaultValues={{ name: "", email: "" }}
        isPending={props.pending}
        lang={props.locale}
        dir={props.locale === "ur-IN" ? "rtl" : "ltr"}
        onSubmit={async ({ name, email }) => {
          if (props.emailAvailable)
            await props.onSubmit({ email, ...(creating && name ? { name } : {}) });
        }}
        className="space-y-3"
      >
        {({ control }) => (
          <>
            <FormBody className="gap-3">
              <FormSection
                heading="h2"
                title={<span className="sr-only">{props.sectionLabel}</span>}
                className="gap-0"
              >
                {[
                  ...(creating
                    ? [
                        {
                          name: "name" as const,
                          label: props.nameLabel,
                          type: "text" as const,
                          autoComplete: "name",
                        },
                      ]
                    : []),
                  {
                    name: "email" as const,
                    label: props.emailLabel,
                    type: "email" as const,
                    autoComplete: "email",
                  },
                ].map(({ name, label, type, autoComplete }) => (
                  <FormKit.Field
                    key={name}
                    name={name}
                    control={control}
                    render={({ field, fieldState }) => (
                      <TextField
                        {...FormKit.bindField({ field, fieldState }, props.pending)}
                        id={`auth-${name}`}
                        label={label}
                        autoComplete={autoComplete}
                        required
                        locale={props.locale}
                        dir={props.locale === "ur-IN" ? "rtl" : "ltr"}
                        type={type}
                      />
                    )}
                  />
                ))}
              </FormSection>
              {!props.emailAvailable && (
                <p className="text-xs text-muted-foreground">{props.emailUnavailable}</p>
              )}
              {props.feedback !== null && (
                <p className="text-sm text-destructive" role="alert">
                  {props.feedback}
                </p>
              )}
              {props.success !== null && (
                <p className="text-sm text-muted-foreground" role="status">
                  {props.success}
                </p>
              )}
            </FormBody>
            <FormFooter className="justify-start">
              <FormKit.Submit
                disabled={!props.emailAvailable}
                pendingChildren={props.submittingLabel}
                className="w-full"
              >
                {props.submitLabel}
              </FormKit.Submit>
            </FormFooter>
          </>
        )}
      </FormKit>
      <SocialAuthButtons
        labels={props.socialLabels}
        disabled={props.pending}
        providers={props.providers}
        onProvider={props.onProvider}
      />
      <p className="text-center text-sm text-muted-foreground">
        {props.footerLabel} {props.renderFooterLink({ className: "underline" })}
      </p>
    </FormShell>
  );
}

export type WebAccountPanelProps = {
  title: string;
  signedInAs: string;
  roles: readonly string[];
  signOutLabel: string;
  pending: boolean;
  onSignOut: () => void;
  renderHomeLink: (linkProps: { className: string }) => ReactNode;
};

export function WebAccountPanel(props: WebAccountPanelProps) {
  return (
    <div className="mx-auto max-w-md space-y-4">
      <h1 className="text-2xl font-semibold">{props.title}</h1>
      <p className="text-neutral-700">{props.signedInAs}</p>
      <p className="text-sm text-neutral-500">roles: {props.roles.join(", ")}</p>
      <Button
        type="button"
        variant="default"
        size="sm"
        onClick={props.onSignOut}
        disabled={props.pending}
      >
        {props.signOutLabel}
      </Button>
      <p className="text-sm">{props.renderHomeLink({ className: "underline" })}</p>
    </div>
  );
}
