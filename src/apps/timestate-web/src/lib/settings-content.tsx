import type { SupportedLocale } from "@timestate/feature-intl";
import type { SessionUser } from "@timestate/module-auth/client";

import { useLocation, useNavigate } from "@tanstack/react-router";
import { Files, FileType, FolderTree } from "lucide-react";
import { useState } from "react";

import { getMessages } from "@timestate/feature-intl";
import {
  type SettingsLeafPath,
  ShellSectionState,
  useShellTheme,
} from "@timestate/feature-shell-kit";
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
  urlLocales,
  urlRegistry,
} from "@timestate/packages-config/url-registry";
import { Button } from "@timestate/packages-ui/components/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@timestate/packages-ui/components/tabs";

import { authScope } from "@/lib/auth-scope";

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
  if (page === settingsDialogItems.preferences.id)
    return <PersonalPreferences locale={locale} theme={theme} setTheme={setTheme} />;
  if (page === settingsDialogItems.languageRegion.id)
    return (
      <PersonalLanguageRegion
        locale={locale}
        languages={urlLocales.map((language) => {
          const href =
            routeHref(urlRegistry.web.localeRoot, { locale: language }) +
            location.href.slice(routeHref(urlRegistry.web.localeRoot, { locale }).length);
          return (
            <a
              key={language}
              href={href}
              aria-current={locale === language ? "page" : undefined}
              onClick={(event) => {
                if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                event.preventDefault();
                void navigate({ href });
              }}
            >
              {new Intl.DisplayNames([locale], { type: "language" }).of(language) ?? language}
            </a>
          );
        })}
      />
    );
  if (page === settingsDialogItems.currencyFormats.id)
    return <PersonalCurrencyFormats locale={locale} />;
  if (page === settingsDialogItems.aiSettings.id)
    return <AiPreferenceContent locale={locale} session={session} />;
  if (page === settingsDialogItems.usage.id)
    return <UsageContent locale={locale} session={session} />;
  if (page === settingsDialogItems.storage.id)
    return <StorageContent locale={locale} session={session} />;
  return null;
}
