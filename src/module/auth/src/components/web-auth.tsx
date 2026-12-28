import type { ReactNode } from "react";

import { z } from "zod";

import { PasswordField, TextField } from "@timestate/feature-field-kit";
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

type AuthValidation = {
  email: string;
  password: string;
  passwordLength: string;
  name: string;
  passwordMismatch: string;
};
export type AuthCredentials = { email: string; password: string };
export type SignUpInput = AuthCredentials & { name: string };
export type SessionUser = { readonly id: string; readonly roles: readonly string[] };

type WebAuthProps = {
  title: string;
  description: string;
  socialLabels: SocialAuthLabels;
  sectionLabel: string;
  emailLabel: string;
  passwordLabel: string;
  showPasswordLabel: string;
  hidePasswordLabel: string;
  submitLabel: string;
  submittingLabel: string;
  footerLabel: string;
  renderFooterLink: (linkProps: { className: string }) => ReactNode;
  pending: boolean;
  feedback: string | null;
  validation: AuthValidation;
  locale: string;
} & (
  | { mode: "sign-in"; onSubmit: (input: AuthCredentials) => void | Promise<void> }
  | {
      mode: "sign-up";
      nameLabel: string;
      confirmPasswordLabel: string;
      onSubmit: (input: SignUpInput) => void | Promise<void>;
    }
);

export function WebAuthForm(props: WebAuthProps) {
  const creating = props.mode === "sign-up";
  const schema = z
    .object({
      name: creating ? z.string().trim().min(1, props.validation.name) : z.string(),
      email: z
        .string()
        .trim()
        .pipe(z.email({ error: props.validation.email })),
      password: creating
        ? z
            .string()
            .min(8, props.validation.passwordLength)
            .max(128, props.validation.passwordLength)
        : z.string().min(1, props.validation.password),
      confirmPassword: z.string(),
    })
    .refine((values) => !creating || values.password === values.confirmPassword, {
      path: ["confirmPassword"],
      message: props.validation.passwordMismatch,
    });
  const fields = [
    ...(props.mode === "sign-up"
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
    {
      name: "password" as const,
      label: props.passwordLabel,
      type: "password" as const,
      autoComplete: creating ? "new-password" : "current-password",
    },
    ...(props.mode === "sign-up"
      ? [
          {
            name: "confirmPassword" as const,
            label: props.confirmPasswordLabel,
            type: "password" as const,
            autoComplete: "new-password",
          },
        ]
      : []),
  ];

  return (
    <FormShell className="mx-auto w-full max-w-md gap-4">
      <FormHeader heading="h1" title={props.title} description={props.description} />
      <FormKit
        key={props.mode}
        schema={schema}
        defaultValues={{ name: "", email: "", password: "", confirmPassword: "" }}
        isPending={props.pending}
        lang={props.locale}
        dir={props.locale === "ur-IN" ? "rtl" : "ltr"}
        onSubmit={async ({ name, email, password }) => {
          const credentials = { email, password };
          if (props.mode === "sign-up") await props.onSubmit({ ...credentials, name });
          else await props.onSubmit(credentials);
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
                {fields.map(({ name, label, type, autoComplete }) => (
                  <FormKit.Field
                    key={name}
                    name={name}
                    control={control}
                    render={({ field, fieldState }) => {
                      const binding = FormKit.bindField({ field, fieldState }, props.pending);
                      const common = {
                        ...binding,
                        id: `auth-${name}`,
                        label,
                        autoComplete,
                        required: true,
                        locale: props.locale,
                        dir: props.locale === "ur-IN" ? ("rtl" as const) : ("ltr" as const),
                      };
                      return type === "password" ? (
                        <PasswordField
                          {...common}
                          showPasswordLabel={props.showPasswordLabel}
                          hidePasswordLabel={props.hidePasswordLabel}
                        />
                      ) : (
                        <TextField {...common} type={type} />
                      );
                    }}
                  />
                ))}
              </FormSection>
              {props.feedback !== null ? (
                <p className="text-sm text-destructive" role="alert">
                  {props.feedback}
                </p>
              ) : null}
            </FormBody>
            <FormFooter className="justify-start">
              <FormKit.Submit pendingChildren={props.submittingLabel} className="w-full">
                {props.submitLabel}
              </FormKit.Submit>
            </FormFooter>
          </>
        )}
      </FormKit>
      <SocialAuthButtons labels={props.socialLabels} disabled={props.pending} />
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
