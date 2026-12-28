"use client";

import type { ActionVariant } from "./action.types.js";

import { UserRound } from "lucide-react";

import { Button } from "@timestate/packages-ui/components/button";

import { ActionTooltip } from "./action-tooltip.js";

export function AccountAction({
  href,
  label = "Account",
  variant = "full",
}: {
  href: string;
  label?: string;
  variant?: ActionVariant;
}) {
  return (
    <ActionTooltip variant={variant} label={label}>
      <Button
        render={<a href={href} />}
        variant="ghost"
        size={variant === "icon" ? "icon" : "default"}
        aria-label={label}
        title={label}
      >
        <UserRound aria-hidden="true" />
        {variant === "full" && label}
      </Button>
    </ActionTooltip>
  );
}
