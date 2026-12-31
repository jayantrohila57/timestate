"use client";

import type { ComponentProps } from "react";
import type { FieldBaseProps, FieldValueProps } from "../core.js";

import { defineFieldPlugin, requiredIssue } from "../core.js";

/** Native picker bridge: browser file selection is always user-triggered; resets permit reselecting a file. */
export type FileFieldProps = FieldBaseProps &
  FieldValueProps<readonly File[]> &
  Omit<
    ComponentProps<"input">,
    keyof FieldBaseProps | keyof FieldValueProps<readonly File[]> | "type"
  >;
export function FileField({
  label,
  description: _description,
  error,
  hidden,
  hideLabel: _hideLabel,
  locale,
  loading,
  value: _value,
  defaultValue: _defaultValue,
  onValueChange,
  onChange,
  onBlur,
  ...props
}: FileFieldProps) {
  if (hidden) return null;
  return (
    <input
      {...props}
      type="file"
      lang={locale}
      disabled={props.disabled || loading}
      aria-label={props["aria-label"] ?? (typeof label === "string" ? label : undefined)}
      aria-invalid={props["aria-invalid"] ?? (error ? true : undefined)}
      onBlur={onBlur}
      onChange={(e) => {
        const files = Array.from(e.currentTarget.files ?? []);
        onChange?.(e);
        onValueChange?.(files);
        e.currentTarget.value = "";
      }}
    />
  );
}
export const filePlugin = defineFieldPlugin<readonly File[], FileFieldProps>({
  id: "file",
  Component: FileField,
  empty: [],
  validate: (value, { required }) => (required && value.length === 0 ? requiredIssue : undefined),
});
