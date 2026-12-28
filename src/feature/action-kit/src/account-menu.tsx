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
  signOut: ActionDescriptor;
  children?: ReactNode;
  errorMessage?: string;
}) {
  const runner = useAction(signOut);
  return (
    <>
      <DropdownMenu>
        <ActionTooltip variant={variant} label={menuLabel}>
          <DropdownMenuTrigger
            render={
              <Button
                variant="ghost"
                size={variant === "icon" ? "icon" : "default"}
                aria-label={menuLabel}
                title={menuLabel}
                aria-busy={runner.pending}
              />
            }
          >
            {runner.pending ? (
              <Spinner aria-hidden="true" />
            ) : (
              <Avatar className="[--avatar-size:--spacing(5)]">
                {identity?.image && <AvatarImage src={identity.image} alt="" />}
                <AvatarFallback>
                  {identity?.initials ?? <UserRound aria-hidden="true" className="size-3.5" />}
                </AvatarFallback>
              </Avatar>
            )}
            {variant === "full" && (identity?.name ?? accountLabel)}
          </DropdownMenuTrigger>
        </ActionTooltip>
        <DropdownMenuContent align="end" className="min-w-44">
          {(identity?.name || identity?.subtitle) && (
            <>
              <DropdownMenuGroup>
                <DropdownMenuLabel>
                  <span className="block font-medium text-foreground">{identity?.name}</span>
                  {identity?.subtitle && (
                    <span className="block truncate">{identity.subtitle}</span>
                  )}
                </DropdownMenuLabel>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
            </>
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
