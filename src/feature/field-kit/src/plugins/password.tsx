"use client";

import { EyeIcon, EyeOffIcon } from "lucide-react";
import { useEffect, useId, useState } from "react";

import { Button } from "@timestate/packages-ui/components/button";

import { defineFieldPlugin, requiredIssue, useFieldKitLocalization } from "../core.js";
import { TextField, type TextFieldProps } from "../fields/field-text.js";

export type PasswordFieldProps = Omit<TextFieldProps, "type" | "endAdornment"> & {
  showPasswordLabel?: string | undefined;
  hidePasswordLabel?: string | undefined;
};

/** Masked string input with a local, accessible visibility control. */
export function PasswordField({
  id,
  className,
  disabled,
  readOnly,
  loading,
  hidden,
  showPasswordLabel,
  hidePasswordLabel,
  ...props
}: PasswordFieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const [revealed, setRevealed] = useState(false);
  const localized = useFieldKitLocalization({ locale: props.locale, dir: props.dir });
  const locked = Boolean(disabled || readOnly || loading || hidden);
  const visible = revealed && !locked;

  useEffect(() => {
    if (locked) setRevealed(false);
  }, [locked]);

  if (hidden) return null;

  const hiddenLabel =
    localized.text(showPasswordLabel) ?? localized.t("field.password.show", "Show password");
  const visibleLabel =
    localized.text(hidePasswordLabel) ?? localized.t("field.password.hide", "Hide password");
  const label = visible ? visibleLabel : hiddenLabel;

  return (
    <TextField
      {...props}
      className={className}
      id={inputId}
      type={visible ? "text" : "password"}
      disabled={disabled}
      readOnly={readOnly}
      loading={loading}
      endAdornment={
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          disabled={locked}
          aria-label={label}
          title={label}
          aria-controls={inputId}
          aria-pressed={visible}
          onClick={() => setRevealed((current) => !current)}
        >
          {visible ? <EyeOffIcon aria-hidden /> : <EyeIcon aria-hidden />}
        </Button>
      }
    />
  );
}

export const passwordPlugin = defineFieldPlugin<string, PasswordFieldProps>({
  id: "password",
  Component: PasswordField,
  empty: "",
  validate: (value, { required }) => (value || !required ? undefined : requiredIssue),
});
