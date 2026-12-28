"use client";

import type { ActionDescriptor, ActionVariant } from "./action.types.js";

import { LoaderCircle, MousePointerClick } from "lucide-react";

import { Button } from "@timestate/packages-ui/components/button";

import { Confirmation } from "./action-confirmation.js";
import { useAction } from "./action-runner.js";
import { ActionTooltip } from "./action-tooltip.js";

export function ActionButton({
  action,
  variant = "full",
  errorMessage = "Action failed. Try again.",
}: {
  action: ActionDescriptor;
  variant?: ActionVariant;
  errorMessage?: string;
}) {
  const runner = useAction(action);
  return (
    <>
      <ActionTooltip variant={variant} label={action.label}>
        <Button
          variant={action.destructive ? "destructive" : "ghost"}
          size={variant === "icon" ? "icon" : "default"}
          aria-label={action.label}
          title={action.label}
          disabled={action.disabled || runner.pending}
          aria-busy={runner.pending}
          onClick={runner.request}
        >
          {runner.pending ? (
            <LoaderCircle aria-hidden="true" className="motion-safe:animate-spin" />
          ) : (
            (action.icon ?? <MousePointerClick aria-hidden="true" />)
          )}
          {variant === "full" && <span>{action.label}</span>}
        </Button>
      </ActionTooltip>
      {runner.error && (
        <span role="alert" className="text-xs text-destructive">
          {errorMessage}
        </span>
      )}
      <Confirmation action={action} runner={runner} />
    </>
  );
}
