"use client";

import type { ActionDescriptor, ActionVariant } from "./action.types.js";

import { LogOut } from "lucide-react";

import { ActionButton } from "./action-button.js";

export function SignOutButton({
  action,
  variant = "full",
}: {
  action: ActionDescriptor;
  variant?: ActionVariant;
}) {
  return <ActionButton variant={variant} action={{ ...action, icon: action.icon ?? <LogOut /> }} />;
}
