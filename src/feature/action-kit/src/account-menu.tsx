"use client";

import type { ReactNode } from "react";
import type { AccountIdentity, ActionDescriptor, ActionVariant } from "./action.types.js";

import { LogOut, UserRound } from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@timestate/packages-ui/components/avatar";
import { Button } from "@timestate/packages-ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuLinkItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@timestate/packages-ui/components/dropdown-menu";
import { Spinner } from "@timestate/packages-ui/components/spinner";

import { Confirmation } from "./action-confirmation.js";
import { useAction } from "./action-runner.js";
import { ActionTooltip } from "./action-tooltip.js";

export function AccountMenu({
  identity,
  accountHref,
  onAccountNavigate,
  accountLabel = "Account",
  menuLabel = "Account menu",
  variant = "icon",
  appearance = "ghost",
  signOut,
  children,
  errorMessage = "Could not sign out. Try again.",
}: {
  identity?: AccountIdentity;
  accountHref?: string;
  onAccountNavigate?: (href: string) => void;
  accountLabel?: string;
  menuLabel?: string;
  variant?: ActionVariant;
  appearance?: "ghost" | "outline";
  signOut: ActionDescriptor;
  children?: ReactNode;
  errorMessage?: string;
}) {
  const runner = useAction(signOut);
  const flushAvatar = appearance === "outline" && variant === "icon";
  return (
    <>
      <DropdownMenu>
        <ActionTooltip variant={variant} label={menuLabel}>
          <DropdownMenuTrigger
            render={
              <Button
                variant={appearance}
                size={variant === "icon" ? "icon" : "default"}
                aria-label={menuLabel}
                title={menuLabel}
                aria-busy={runner.pending}
                className={flushAvatar ? "size-7 overflow-hidden p-0 sm:size-7" : undefined}
              />
            }
          >
            {runner.pending ? (
              <Spinner aria-hidden="true" />
            ) : (
              <Avatar
                className={
                  flushAvatar
                    ? "absolute inset-0 size-full rounded-none [--avatar-size:--spacing(6)]"
                    : "[--avatar-size:--spacing(5)]"
                }
              >
                {identity?.image && <AvatarImage src={identity.image} alt="" />}
                <AvatarFallback className="bg-primary text-primary-foreground">
                  {identity?.initials ?? <UserRound aria-hidden="true" className="size-3.5" />}
                </AvatarFallback>
              </Avatar>
            )}
            {variant === "full" && (identity?.name ?? accountLabel)}
          </DropdownMenuTrigger>
        </ActionTooltip>
        <DropdownMenuContent
          align="end"
          className="action-kit-menu-popup min-w-44 max-w-[min(18rem,calc(100vw-2rem))]"
        >
          {(identity?.name || identity?.subtitle) && (
            <>
              <DropdownMenuGroup>
                <DropdownMenuLabel>
                  <span
                    className="block truncate font-medium text-foreground"
                    title={identity?.name}
                  >
                    {identity?.name}
                  </span>
                  {identity?.subtitle && (
                    <span className="block truncate" title={identity.subtitle}>
                      {identity.subtitle}
                    </span>
                  )}
                </DropdownMenuLabel>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
            </>
          )}
          {!accountHref && onAccountNavigate && (
            <DropdownMenuItem onClick={() => onAccountNavigate("")}>
              <UserRound />
              {accountLabel}
            </DropdownMenuItem>
          )}
          {accountHref && (
            <DropdownMenuLinkItem
              render={
                <a
                  href={accountHref}
                  onClick={(event) => {
                    if (
                      !onAccountNavigate ||
                      event.defaultPrevented ||
                      event.button !== 0 ||
                      event.ctrlKey ||
                      event.metaKey ||
                      event.shiftKey ||
                      event.altKey
                    )
                      return;
                    event.preventDefault();
                    onAccountNavigate(accountHref);
                  }}
                />
              }
            >
              <UserRound />
              {accountLabel}
            </DropdownMenuLinkItem>
          )}
          {children}
          <DropdownMenuItem
            variant={signOut.destructive ? "destructive" : "default"}
            disabled={signOut.disabled || runner.pending}
            onClick={runner.request}
          >
            <LogOut />
            {signOut.label}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {runner.error && (
        <span role="alert" className="text-xs text-destructive">
          {errorMessage}
        </span>
      )}
      <Confirmation action={signOut} runner={runner} />
    </>
  );
}
