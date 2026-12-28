"use client";

import { AccountAction } from "./account-action.js";
import { AccountMenu } from "./account-menu.js";
import { ActionButton } from "./action-button.js";
import { ActionGroup } from "./action-group.js";
import { SignOutButton } from "./sign-out-button.js";
import { ThemeButton } from "./theme-button.js";

export const ActionKit = {
  Group: ActionGroup,
  Button: ActionButton,
  ThemeButton,
  AccountMenu,
  AccountAction,
  SignOutButton,
};
