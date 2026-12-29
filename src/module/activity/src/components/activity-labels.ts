import { getMessages } from "@timestate/feature-intl";

import { activityGroups } from "../schema/activity.groups.js";

const defaults = {
  feedDescription: "Review recent changes and account activity.",
  allActions: "All actions",
  allOutcomes: "All outcomes",
  actionFilter: "Filter by action",
  outcomeFilter: "Filter by outcome",
  refresh: "Refresh",
  browserPreference: "Browser-reported preference change",
  browserReported: "Reported by your browser; not proof of a saved server setting.",
  theme: "Theme",
  density: "Density",
  sidebar: "Desktop sidebar",
  zoom: "Interface scale",
  language: "Language",
  region: "Region",
  currency: "Currency display",
  datetime: "Date and time display",
  numberFormat: "Number formatting",
  profileUpdated: "Profile update",
  connectionStarted: "Account connection started",
  connectionRemoved: "Account disconnected",
  sessionRevoked: "Session sign-out",
  sessionsRevoked: "Other sessions sign-out",
  mcpRevoked: "MCP access revocation",
  aiPreferenceUpdated: "AI configuration update",
  notificationRead: "Notification marked read",
  notificationUnread: "Notification marked unread",
  notificationsRead: "All notifications marked read",
  accountExport: "Account details export",
  signIn: "Sign-in",
  sessionCreated: "Sign-in completed",
  mcpAuthorized: "MCP access authorized",
  signOut: "Sign-out",
  signUp: "Account creation",
  passwordChanged: "Password change",
  otherActivity: "Workspace activity",
  heatmap: "Activity over time",
  heatmapDescription: "Daily activity counts (UTC)",
  noActivity: "No activity",
  events: "events",
  clearDate: "Clear date",
  groupAccount: "Account",
  groupWorkspace: "Workspace",
  groupPreferences: "Preferences",
  groupNotifications: "Notifications",
  groupSecurity: "Security",
  deletionRequested: "Account deletion request",
  deletionCancelled: "Account deletion cancellation",
  notificationPreferences: "Notification preference update",
};
type Labels = typeof defaults;
export function activityLabels(locale: string): Labels {
  const messages = getMessages(locale) as unknown as { AuthActivity?: Partial<Labels> };
  return { ...defaults, ...messages.AuthActivity };
}

function localize(label: string, labels: Labels) {
  return (labels as unknown as Readonly<Record<string, string>>)[label] ?? label;
}
export function activityActionLabel(actionId: string, locale: string): string {
  const labels = activityLabels(locale);
  for (const group of activityGroups) {
    const name = (group.actions as Readonly<Record<string, string>>)[actionId];
    if (name) return localize(name, labels);
  }
  return labels.otherActivity;
}
export function preferenceCategoryLabel(category: string | null, locale: string) {
  const labels = activityLabels(locale);
  const categories = {
    theme: labels.theme,
    density: labels.density,
    sidebar: labels.sidebar,
    zoom: labels.zoom,
    language: labels.language,
    region: labels.region,
    currency: labels.currency,
    datetime: labels.datetime,
    "number-format": labels.numberFormat,
  };
  return (
    (categories as Readonly<Record<string, string>>)[category ?? ""] ?? labels.groupPreferences
  );
}
