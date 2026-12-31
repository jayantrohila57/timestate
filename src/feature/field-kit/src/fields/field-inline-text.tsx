"use client";

import type { FieldBaseProps, FieldValueProps } from "../core.js";

import { Input, type InputProps } from "@timestate/packages-ui/components/input";

import { defineFieldPlugin, requiredIssue } from "../core.js";

/** Inline editors retain the host's composite ARIA and focus behavior without introducing a second layout. */
export type InlineTextFieldProps = FieldBaseProps &
  FieldValueProps<string> &
  Omit<InputProps, keyof FieldBaseProps | keyof FieldValueProps<string>>;
export function InlineTextField({
  label,
  description: _description,
  error,
  hidden,
  hideLabel: _hideLabel,
  locale,
  dir,
  loading,
  onValueChange,
  onChange,
  onBlur,
  value,
  defaultValue,
  ...props
}: InlineTextFieldProps) {
  if (hidden) return null;
  return (
    <Input
      {...props}
      value={value}
      defaultValue={defaultValue}
      lang={locale}
      dir={dir}
      disabled={props.disabled || loading}
      aria-label={props["aria-label"] ?? (typeof label === "string" ? label : undefined)}
      aria-invalid={props["aria-invalid"] ?? (error ? true : undefined)}
      onBlur={onBlur}
      onChange={(e) => {
        onChange?.(e);
        onValueChange?.(e.currentTarget.value);
      }}
    />
  );
}
export const inlineTextPlugin = defineFieldPlugin<string, InlineTextFieldProps>({
  id: "inline-text",
  Component: InlineTextField,
  empty: "",
  validate: (value, { required }) => (required && !value.trim() ? requiredIssue : undefined),
});
