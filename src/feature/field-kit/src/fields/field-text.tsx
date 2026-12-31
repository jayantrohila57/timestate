"use client";

import type { ComponentProps, ReactNode, Ref } from "react";
import type { FieldBaseProps, FieldValueProps } from "../core.js";

import { Input } from "@timestate/packages-ui/components/input";

import { defineFieldPlugin, FieldShell, requiredIssue, useFieldKitLocalization } from "../core.js";

export type TextFieldProps = FieldBaseProps &
  FieldValueProps<string> & {
    type?: "text" | "email" | "password" | "search" | "tel" | "url";
    placeholder?: string;
    autoComplete?: string;
    maxLength?: number;
    inputMode?: ComponentProps<"input">["inputMode"];
    ref?: Ref<HTMLInputElement> | undefined;
    endAdornment?: ReactNode | undefined;
  };

export function TextField({
  type = "text",
  value,
  defaultValue,
  onValueChange,
  placeholder,
  autoComplete,
  maxLength,
  inputMode,
  ref,
  endAdornment,
  ...field
}: TextFieldProps) {
  const localized = useFieldKitLocalization();
  return (
    <FieldShell {...field}>
      {(control) => (
        <div className="relative min-w-0">
          <Input
            {...control}
            className={endAdornment ? "[&>input]:pe-9" : undefined}
            ref={ref}
            name={field.name}
            type={type}
            value={value}
            defaultValue={defaultValue}
            onChange={(event) => onValueChange?.(event.currentTarget.value)}
            onBlur={field.onBlur}
            required={field.required}
            readOnly={field.readOnly}
            placeholder={localized.text(placeholder)}
            autoComplete={autoComplete}
            maxLength={maxLength}
            inputMode={inputMode}
          />
          {endAdornment && (
            <div className="absolute inset-y-0 end-1 flex items-center">{endAdornment}</div>
          )}
        </div>
      )}
    </FieldShell>
  );
}

export const textPlugin = defineFieldPlugin<string, TextFieldProps>({
  id: "text",
  Component: TextField,
  empty: "",
  validate: (value, options) =>
    options.required && !value.trim()
      ? requiredIssue
      : options.maxLength !== undefined && value.length > options.maxLength
        ? { key: "field.text.maxLength", fallback: "Value is too long." }
        : undefined,
});
