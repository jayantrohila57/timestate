"use client";
import type { Ref } from "react";
import type { FieldBaseProps, FieldValueProps } from "../core.js";

import { Input } from "@timestate/packages-ui/components/input";

import { FieldShell } from "../core.js";

/** Number plugin follows the shared Feature Kit controlled nullable number contract. */
export type NumberFieldProps = FieldBaseProps &
  FieldValueProps<number | null> & {
    min?: number;
    max?: number;
    step?: number | "any";
    ref?: Ref<HTMLInputElement>;
  };
export function NumberField({
  value,
  defaultValue,
  onValueChange,
  min,
  max,
  step = "any",
  ref,
  ...field
}: NumberFieldProps) {
  return (
    <FieldShell {...field}>
      {(control) => (
        <Input
          {...control}
          nativeInput
          type="number"
          ref={ref}
          name={field.name}
          value={value === undefined ? undefined : (value ?? "")}
          defaultValue={defaultValue === undefined ? undefined : (defaultValue ?? "")}
          min={min}
          max={max}
          step={step}
          required={field.required}
          readOnly={field.readOnly}
          onBlur={field.onBlur}
          onChange={(event) => {
            const n = event.currentTarget.valueAsNumber;
            onValueChange?.(Number.isFinite(n) ? n : null);
          }}
        />
      )}
    </FieldShell>
  );
}
