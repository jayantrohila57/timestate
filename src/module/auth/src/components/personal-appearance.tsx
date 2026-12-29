import type { ThemeMode } from "@timestate/feature-action-kit";
import type { ReactNode } from "react";

import {
  Download,
  FileCheck,
  LayoutGrid,
  Palette,
  PanelLeft,
  Scan,
  ShieldCheck,
} from "lucide-react";

import { ActionKit } from "@timestate/feature-action-kit";
import { FormSection, FormShell } from "@timestate/feature-form-kit/layout";
import { getMessages, getRegionalLocaleProfile } from "@timestate/feature-intl";
import { Badge } from "@timestate/packages-ui/components/badge";
import { Button } from "@timestate/packages-ui/components/button";
import { DataDetails } from "@timestate/packages-ui/components/data-panel";

export function PersonalAppearance({
  locale,
  theme,
  setTheme,
  languages,
}: {
  locale: string;
  theme: ThemeMode;
  setTheme: (mode: ThemeMode) => void;
  languages: ReactNode;
}) {
  const labels = getMessages(locale).AuthPersonal;
  return (
    <FormShell className="w-full max-w-2xl">
      <FormSection title={labels.appearance} description={labels.appearanceDescription}>
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm">{labels.theme}</span>
          <ActionKit.ThemeButton
            value={theme}
            onChange={setTheme}
            variant="full"
            label={labels.theme}
            labels={{ light: labels.light, dark: labels.dark, system: labels.system }}
          />
        </div>
        <div className="grid gap-2">
          <span className="text-sm">{labels.language}</span>
          <nav
            aria-label={labels.language}
            className="flex flex-wrap gap-3 text-sm [&_a[aria-current=page]]:font-semibold [&_a]:underline"
          >
            {languages}
          </nav>
        </div>
      </FormSection>
    </FormShell>
  );
}

export function PersonalTheme({
  locale,
  theme,
  setTheme,
}: {
  locale: string;
  theme: ThemeMode;
  setTheme: (mode: ThemeMode) => void;
}) {
  const messages = getMessages(locale);
  const labels = messages.AuthPersonal;
  return (
    <FormSection
      title={
        <span className="flex min-w-0 items-center gap-2">
          <Palette aria-hidden className="size-4 shrink-0 text-muted-foreground" />
          {labels.theme}
        </span>
      }
      description={messages.AuthSections.themeDescription}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline">{labels[theme]}</Badge>
          <ActionKit.ThemeButton
            value={theme}
            onChange={setTheme}
            variant="full"
            label={labels.theme}
            labels={{ light: labels.light, dark: labels.dark, system: labels.system }}
          />
        </div>
      }
      className="gap-0 p-3 [&>div:last-child:empty]:hidden"
    />
  );
}

export function PersonalPrivacyData({
  locale,
  consentCount,
  onExport,
  exportPending = false,
}: {
  locale: string;
  consentCount?: number;
  onExport?: () => void;
  exportPending?: boolean;
}) {
  const labels = getMessages(locale).AuthSections;
  const unavailable = <Badge variant="secondary">{labels.comingSoon}</Badge>;
  const rowClass = "gap-0 p-3 [&>div:last-child:empty]:hidden";
  return (
    <FormShell className="w-full min-w-0 gap-3">
      {consentCount === undefined && !onExport && (
        <p className="text-xs text-muted-foreground">{labels.comingSoonDescription}</p>
      )}
      <div className="divide-y overflow-hidden rounded-md border bg-muted/15">
        <FormSection
          title={
            <span className="flex items-center gap-2">
              <ShieldCheck aria-hidden className="size-4 shrink-0 text-muted-foreground" />
              {consentCount === undefined ? labels.consents : labels.mcpConsents}
            </span>
          }
          description={
            consentCount === undefined ? labels.consentsDescription : labels.mcpConsentsDescription
          }
          actions={
            consentCount === undefined ? (
              unavailable
            ) : (
              <Badge variant="outline" className="tabular-nums">
                {new Intl.NumberFormat(locale).format(consentCount)}
              </Badge>
            )
          }
          className={rowClass}
        />
        <FormSection
          title={
            <span className="flex items-center gap-2">
              <FileCheck aria-hidden className="size-4 shrink-0 text-muted-foreground" />
              {labels.legalAcceptance}
            </span>
          }
          description={labels.legalAcceptanceDescription}
          actions={unavailable}
          className={rowClass}
        />
        <FormSection
          title={
            <span className="flex items-center gap-2">
              <Download aria-hidden className="size-4 shrink-0 text-muted-foreground" />
              {labels.dataExport}
            </span>
          }
          description={
            onExport ? labels.exportAccountDetailsDescription : labels.dataExportDescription
          }
          actions={
            onExport ? (
              <Button
                size="sm"
                variant="outline"
                type="button"
                disabled={exportPending}
                aria-busy={exportPending}
                onClick={onExport}
              >
                <Download aria-hidden />
                {exportPending ? labels.exportAccountDetailsPending : labels.exportAccountDetails}
              </Button>
            ) : (
              unavailable
            )
          }
          className={rowClass}
        />
      </div>
    </FormShell>
  );
}

type AppearanceLayout = {
  density: "compact" | "comfortable";
  sidebarOpen: boolean;
  zoom: 90 | 100 | 110 | 125;
};
function PreferenceOptions<T extends string | boolean | number>({
  label,
  selected,
  choices,
  onSelect,
}: {
  label: string;
  selected: T;
  choices: readonly { value: T; label: string }[];
  onSelect: (value: T) => void;
}) {
  return (
    <fieldset className="flex min-w-0 flex-wrap items-center gap-1">
      <legend className="sr-only">{label}</legend>
      {choices.map((choice) => (
        <Button
          key={String(choice.value)}
          type="button"
          size="sm"
          variant={selected === choice.value ? "default" : "outline"}
          aria-pressed={selected === choice.value}
          onClick={() => onSelect(choice.value)}
        >
          {choice.label}
        </Button>
      ))}
    </fieldset>
  );
}
/** Browser-local layout preferences use live, host-supplied state and callbacks. */
export function PersonalPreferences({
  locale,
  theme,
  setTheme,
  appearance,
  onAppearanceChange,
  appearancePersistent,
}: {
  locale: string;
  theme: ThemeMode;
  setTheme: (mode: ThemeMode) => void;
  appearance: AppearanceLayout;
  onAppearanceChange: (patch: Partial<AppearanceLayout>) => void;
  appearancePersistent: boolean;
}) {
  const labels = getMessages(locale).AuthSections;
  const rowClass = "gap-0 p-3 [&>div:last-child:empty]:hidden";
  const formatZoom = (value: AppearanceLayout["zoom"]) =>
    new Intl.NumberFormat(locale, { style: "percent" }).format(value / 100);
  const zoomChoices = ([90, 100, 110, 125] as const).map((value) => ({
    value,
    label: formatZoom(value),
  }));
  return (
    <FormShell className="w-full min-w-0 gap-3">
      <div className="divide-y overflow-hidden rounded-md border bg-muted/15">
        <PersonalTheme locale={locale} theme={theme} setTheme={setTheme} />
        <FormSection
          title={
            <span className="flex items-center gap-2">
              <LayoutGrid aria-hidden className="size-4 shrink-0 text-muted-foreground" />
              {labels.density}
            </span>
          }
          description={labels.densityDescription}
          actions={
            <PreferenceOptions<AppearanceLayout["density"]>
              label={labels.density}
              selected={appearance.density}
              choices={[
                { value: "compact", label: labels.densityCompact },
                { value: "comfortable", label: labels.densityComfortable },
              ]}
              onSelect={(density) => onAppearanceChange({ density })}
            />
          }
          className={rowClass}
        />
        <FormSection
          title={
            <span className="flex items-center gap-2">
              <PanelLeft aria-hidden className="size-4 shrink-0 text-muted-foreground" />
              {labels.sidebar}
            </span>
          }
          description={labels.sidebarDescription}
          actions={
            <PreferenceOptions<boolean>
              label={labels.sidebar}
              selected={appearance.sidebarOpen}
              choices={[
                { value: true, label: labels.sidebarExpanded },
                { value: false, label: labels.sidebarCollapsed },
              ]}
              onSelect={(sidebarOpen) => onAppearanceChange({ sidebarOpen })}
            />
          }
          className={rowClass}
        />
        <FormSection
          title={
            <span className="flex items-center gap-2">
              <Scan aria-hidden className="size-4 shrink-0 text-muted-foreground" />
              {labels.zoom}
            </span>
          }
          description={labels.zoomDescription}
          actions={
            <PreferenceOptions<AppearanceLayout["zoom"]>
              label={labels.zoom}
              selected={appearance.zoom}
              choices={zoomChoices}
              onSelect={(zoom) => onAppearanceChange({ zoom })}
            />
          }
          className={rowClass}
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="min-w-0 flex-1 basis-40 text-xs text-muted-foreground" role="status">
          {appearancePersistent ? labels.appearanceBrowserScope : labels.appearanceSessionOnly}
        </p>
        <Button
          variant="outline"
          size="sm"
          type="button"
          disabled={
            appearance.density === "compact" && appearance.sidebarOpen && appearance.zoom === 100
          }
          onClick={() => onAppearanceChange({ density: "compact", sidebarOpen: true, zoom: 100 })}
        >
          {labels.appearanceReset}
        </Button>
      </div>
    </FormShell>
  );
}

export function PersonalLanguage({ locale, languages }: { locale: string; languages: ReactNode }) {
  const labels = getMessages(locale).AuthSections;
  return (
    <FormSection title={labels.language} description={labels.languageDescription}>
      <nav
        aria-label={labels.language}
        className="flex flex-wrap gap-2 [&_a]:rounded-md [&_a]:border [&_a]:px-3 [&_a]:py-2 [&_a]:text-xs [&_a:hover]:underline [&_a[aria-current=page]]:border-primary [&_a[aria-current=page]]:bg-primary/10 [&_a[aria-current=page]]:font-medium"
      >
        {languages}
      </nav>
    </FormSection>
  );
}

export { PersonalCurrencyFormats, PersonalLanguageRegion } from "./personal-regional-settings.js";

export function PersonalRegionalPreference({
  locale,
  kind,
}: {
  locale: string;
  kind: "region" | "currency" | "dateTime" | "numbers";
}) {
  const labels = getMessages(locale).AuthSections,
    profile = getRegionalLocaleProfile(locale);
  const information = {
    region:
      new Intl.DisplayNames([locale], { type: "region" }).of(profile.region) ?? profile.region,
    currency: profile.currency,
    dateTime: profile.timeZone,
    numbers: new Intl.NumberFormat(locale).format(1234567.89),
  };
  return (
    <FormSection title={labels[kind]} description={labels[`${kind}Description`]}>
      <DataDetails
        entries={[
          { label: labels[kind], value: information[kind] },
          { label: labels.language, value: profile.locale },
        ]}
      />
    </FormSection>
  );
}
