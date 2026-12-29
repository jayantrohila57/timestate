import type { DisplayPreferenceOverrides, SupportedLocale } from "@timestate/feature-intl";
import type { SessionUser } from "@timestate/module-auth/client";

import { useLocation, useNavigate } from "@tanstack/react-router";
import { Files, FileType, FolderTree } from "lucide-react";
import { useState, useSyncExternalStore } from "react";

import {
  getDevicePreferencesSnapshot,
  getMessages,
  parseDeviceDisplayPreferences,
  saveDeviceDisplayPreferences,
  subscribeDeviceDisplayPreferences,
} from "@timestate/feature-intl";
import {
  type SettingsLeafPath,
  ShellSectionState,
  useShellTheme,
} from "@timestate/feature-shell-kit";
import {
  type PreferenceChangeCategory,
  useReportPreferenceChange,
} from "@timestate/module-activity/client";
import {
  PersonalAiPreference,
  PersonalAiUsage,
  PersonalCurrencyFormats,
  PersonalLanguageRegion,
  PersonalPreferences,
  updateAiCredential,
  useAiPreference,
  useAiUsage,
  useUpdateAiPreference,
} from "@timestate/module-auth/client";
import { useFileList, useFileStorageQuota } from "@timestate/module-file/client";
import {
  PersonalStorageCategoryBreakdown,
  PersonalStorageFiles,
  PersonalStorageQuota,
  type StorageFileSort,
} from "@timestate/module-file/components";
import {
  routeHref,
  settingsDialogItems,
  urlRegistry,
} from "@timestate/packages-config/url-registry";
import { Button } from "@timestate/packages-ui/components/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@timestate/packages-ui/components/tabs";

import { authScope } from "@/lib/auth-scope";
import { type BrowserAppearance, useBrowserAppearance } from "@/lib/browser-appearance";

type SettingsAccountProps = { locale: string; session: SessionUser };
const emptyInput = { query: {}, params: {}, body: {} };
function AiPreferenceContent({ locale, session }: SettingsAccountProps) {
  const scope = authScope(locale as SupportedLocale, session.id);
  const query = useAiPreference(scope, emptyInput);
  const save = useUpdateAiPreference(scope);
  let state: "loading" | "error" | "data" = "data";
  if (query.isPending) state = "loading";
  else if (query.isError || !query.data) state = "error";
  return (
    <PersonalAiPreference
      locale={locale}
      state={state}
      preference={query.data}
      pending={save.isPending}
      onRetry={() => void query.refetch()}
      onChange={(enabled) => save.mutate({ query: {}, params: {}, body: { enabled } })}
      onProviderChange={(provider) => save.mutate({ query: {}, params: {}, body: { provider } })}
      onModelChange={(purpose, modelId) => {
        if (query.data)
          save.mutate({
            query: {},
            params: {},
            body: { modelSelection: { provider: query.data.provider, purpose, modelId } },
          });
      }}
      onCredentialChange={async (provider, apiKey) => {
        await updateAiCredential.call(scope, { query: {}, params: {}, body: { provider, apiKey } });
        await query.refetch();
      }}
    />
  );
}
function UsageContent({ locale, session }: SettingsAccountProps) {
  const scope = authScope(locale as SupportedLocale, session.id);
  const query = useAiUsage(scope, emptyInput);
  const labels = getMessages(locale).AuthSections;
  let state: "loading" | "error" | "data" = "data";
  if (query.isPending) state = "loading";
  else if (query.isError || !query.data) state = "error";
  return (
    <ShellSectionState
      state={state}
      error={
        <>
          <p className="text-sm text-muted-foreground">{labels.aiUsageUnavailable}</p>
          <Button type="button" variant="outline" size="sm" onClick={() => void query.refetch()}>
            {labels.aiRetry}
          </Button>
        </>
      }
    >
      {query.data && <PersonalAiUsage locale={locale} usage={query.data} />}
    </ShellSectionState>
  );
}
function StorageContent({ locale, session }: SettingsAccountProps) {
  const scope = authScope(locale as SupportedLocale, session.id);
  const query = useFileStorageQuota(scope, emptyInput);
  const [tab, setTab] = useState<"types" | "categories" | "files">("types");
  const [sortBy, setSortBy] = useState<StorageFileSort>("uploaded");
  const [offset, setOffset] = useState(0);
  const limit = 10;
  const files = useFileList(
    scope,
    {
      query: { sortBy, limit, offset, tagMode: "all" },
      params: {},
      body: {},
    },
    { enabled: tab === "files" },
  );
  const labels = getMessages(locale).AuthSections;
  let state: "loading" | "error" | "data" = "data";
  if (query.isPending) state = "loading";
  else if (query.isError || !query.data) state = "error";
  return (
    <ShellSectionState
      state={state}
      error={
        <>
          <p className="text-sm text-muted-foreground">{labels.storageUnavailable}</p>
          <Button type="button" variant="outline" size="sm" onClick={() => void query.refetch()}>
            {labels.aiRetry}
          </Button>
        </>
      }
    >
      {query.data && (
        <>
          <PersonalStorageQuota
            locale={locale}
            quota={query.data}
            labels={labels}
            byType={tab !== "categories"}
          />
          <Tabs
            value={tab}
            onValueChange={(value) => {
              if (value === "types" || value === "categories" || value === "files") setTab(value);
            }}
            className="min-w-0 gap-2 pt-1"
          >
            <TabsList
              variant="underline"
              size="sm"
              aria-label={labels.storageQuota}
              className="max-w-full justify-start overflow-x-auto"
            >
              <TabsTrigger value="types">
                <FileType aria-hidden="true" className="size-3.5 shrink-0" />
                {labels.storageByType}
              </TabsTrigger>
              <TabsTrigger value="categories">
                <FolderTree aria-hidden="true" className="size-3.5 shrink-0" />
                {labels.storageByCategory}
              </TabsTrigger>
              <TabsTrigger value="files">
                <Files aria-hidden="true" className="size-3.5 shrink-0" />
                {labels.storageFiles}
              </TabsTrigger>
            </TabsList>
            <div className="w-full min-w-0 rounded-md border bg-sidebar p-3">
              <TabsContent value="types" className="min-w-0">
                <PersonalStorageCategoryBreakdown
                  locale={locale}
                  quota={query.data}
                  labels={labels}
                  byType
                />
              </TabsContent>
              <TabsContent value="categories" className="min-w-0">
                <PersonalStorageCategoryBreakdown
                  locale={locale}
                  quota={query.data}
                  labels={labels}
                />
              </TabsContent>
              <TabsContent value="files" className="min-w-0">
                <PersonalStorageFiles
                  locale={locale}
                  labels={labels}
                  sortBy={sortBy}
                  onSort={(sort) => {
                    setSortBy(sort);
                    setOffset(0);
                  }}
                  data={files.data}
                  state={files.isPending ? "loading" : files.isError ? "error" : "data"}
                  offset={offset}
                  limit={limit}
                  onPage={setOffset}
                  onRetry={() => void files.refetch()}
                />
              </TabsContent>
            </div>
          </Tabs>
        </>
      )}
    </ShellSectionState>
  );
}

/** Composition adapter for modal-only Settings preferences. */
export function SettingsContent({
  page,
  locale,
  session,
}: { page: SettingsLeafPath } & SettingsAccountProps) {
  const { theme, setTheme } = useShellTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const { appearance, updateAppearance, persistent } = useBrowserAppearance();
  const snapshot = useSyncExternalStore(
    subscribeDeviceDisplayPreferences,
    getDevicePreferencesSnapshot,
    () => "",
  );
  const supportedLocale = locale as SupportedLocale;
  const preferences = parseDeviceDisplayPreferences(supportedLocale, snapshot);
  const activity = useReportPreferenceChange(authScope(supportedLocale, session.id));
  const report = (category: PreferenceChangeCategory) =>
    activity.mutate({ query: {}, params: {}, body: { category } });
  const updateLayout = (patch: Partial<BrowserAppearance>) => {
    const changes: PreferenceChangeCategory[] = [];
    if (patch.density !== undefined && patch.density !== appearance.density)
      changes.push("density");
    if (patch.sidebarOpen !== undefined && patch.sidebarOpen !== appearance.sidebarOpen)
      changes.push("sidebar");
    if (patch.zoom !== undefined && patch.zoom !== appearance.zoom) changes.push("zoom");
    updateAppearance(patch);
    for (const category of changes) report(category);
  };
  function updateDisplay(patch: Partial<DisplayPreferenceOverrides>) {
    saveDeviceDisplayPreferences(supportedLocale, patch);
    const next = parseDeviceDisplayPreferences(supportedLocale);
    const groups = new Set<PreferenceChangeCategory>();
    if (
      next.currency !== preferences.currency ||
      next.currencyDisplay !== preferences.currencyDisplay
    )
      groups.add("currency");
    if (
      next.timeZone !== preferences.timeZone ||
      next.hour12 !== preferences.hour12 ||
      next.dateStyle !== preferences.dateStyle
    )
      groups.add("datetime");
    if (next.useGrouping !== preferences.useGrouping) groups.add("number-format");
    for (const kind of groups) report(kind);
  }
  function changeLocale(next: SupportedLocale) {
    if (next === supportedLocale) return;
    const href =
      routeHref(urlRegistry.web.localeRoot, { locale: next }) +
      location.href.slice(routeHref(urlRegistry.web.localeRoot, { locale }).length);
    saveDeviceDisplayPreferences(next);
    report(next.split("-")[0] === supportedLocale.split("-")[0] ? "region" : "language");
    void navigate({ href });
  }
  if (page === settingsDialogItems.preferences.id)
    return (
      <PersonalPreferences
        locale={locale}
        theme={theme}
        setTheme={(next) => {
          if (next !== theme) {
            setTheme(next);
            report("theme");
          }
        }}
        appearance={appearance}
        onAppearanceChange={updateLayout}
        appearancePersistent={persistent}
      />
    );
  if (page === settingsDialogItems.languageRegion.id)
    return (
      <PersonalLanguageRegion
        locale={locale}
        preferences={preferences}
        onLocaleChange={changeLocale}
        onPreferenceChange={updateDisplay}
      />
    );
  if (page === settingsDialogItems.currencyFormats.id)
    return (
      <PersonalCurrencyFormats
        locale={locale}
        preferences={preferences}
        onPreferenceChange={updateDisplay}
      />
    );
  if (page === settingsDialogItems.aiSettings.id)
    return <AiPreferenceContent locale={locale} session={session} />;
  if (page === settingsDialogItems.usage.id)
    return <UsageContent locale={locale} session={session} />;
  if (page === settingsDialogItems.storage.id)
    return <StorageContent locale={locale} session={session} />;
  return null;
}
