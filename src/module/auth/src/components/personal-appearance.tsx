import type { ThemeMode } from "@timestate/feature-action-kit";
import type { ReactNode } from "react";

import { ActionKit } from "@timestate/feature-action-kit";
import { FormSection, FormShell } from "@timestate/feature-form-kit/layout";
import { getMessages, getRegionalLocaleProfile } from "@timestate/feature-intl";
import { Badge } from "@timestate/packages-ui/components/badge";
import { DataDetails } from "@timestate/packages-ui/components/data-panel";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@timestate/packages-ui/components/empty";
import { Separator } from "@timestate/packages-ui/components/separator";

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
    <FormSection title={labels.theme} description={messages.AuthSections.themeDescription}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Badge variant="outline">{labels[theme]}</Badge>
        <ActionKit.ThemeButton
          value={theme}
          onChange={setTheme}
          variant="full"
          label={labels.theme}
          labels={{ light: labels.light, dark: labels.dark, system: labels.system }}
        />
      </div>
    </FormSection>
  );
}

function PendingSettingsSection({ locale }: { locale: string }) {
  const labels = getMessages(locale).AuthSections;
  return (
    <Empty className="flex-row justify-start gap-3 px-0 py-1 text-start md:py-1">
      <EmptyMedia className="mb-0">
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          className="size-6 text-muted-foreground"
          fill="none"
          stroke="currentColor"
          strokeWidth="1"
          strokeLinecap="round"
        >
          <circle cx="12" cy="12" r="8" />
          <path d="M12 7v5l3 2M2 12h2m16 0h2M12 2v2m0 16v2" />
        </svg>
      </EmptyMedia>
      <EmptyHeader className="items-start text-start">
        <EmptyTitle className="text-xs font-medium">{labels.comingSoon}</EmptyTitle>
        <EmptyDescription className="mt-0 text-xs">{labels.comingSoonDescription}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}

export function PersonalPrivacyData({ locale }: { locale: string }) {
  const labels = getMessages(locale).AuthSections;
  return (
    <FormShell className="w-full min-w-0 gap-4">
      {(["consents", "legalAcceptance", "dataExport"] as const).map((kind, index) => (
        <div className="grid min-w-0 gap-4" key={kind}>
          {index > 0 && <Separator />}
          <FormSection title={labels[kind]} description={labels[`${kind}Description`]}>
            <PendingSettingsSection locale={locale} />
          </FormSection>
        </div>
      ))}
    </FormShell>
  );
}

/** Appearance preferences share one inset page; no nested cards or tabs. */
export function PersonalPreferences({
  locale,
  theme,
  setTheme,
}: {
  locale: string;
  theme: ThemeMode;
  setTheme: (mode: ThemeMode) => void;
}) {
  const labels = getMessages(locale).AuthSections;
  return (
    <FormShell className="w-full min-w-0 gap-4">
      <PersonalTheme locale={locale} theme={theme} setTheme={setTheme} />
      {(["density", "sidebar", "zoom"] as const).map((kind) => (
        <div key={kind} className="grid min-w-0 gap-4">
          <Separator />
          <FormSection title={labels[kind]} description={labels[`${kind}Description`]}>
            <PendingSettingsSection locale={locale} />
          </FormSection>
        </div>
      ))}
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

export function PersonalLanguageRegion({
  locale,
  languages,
}: {
  locale: string;
  languages: ReactNode;
}) {
  return (
    <FormShell className="w-full min-w-0 gap-4">
      <PersonalLanguage locale={locale} languages={languages} />
      <Separator />
      <PersonalRegionalPreference locale={locale} kind="region" />
    </FormShell>
  );
}

export function PersonalCurrencyFormats({ locale }: { locale: string }) {
  return (
    <FormShell className="w-full min-w-0 gap-4">
      <PersonalRegionalPreference locale={locale} kind="currency" />
      <Separator />
      <PersonalRegionalPreference locale={locale} kind="dateTime" />
      <Separator />
      <PersonalRegionalPreference locale={locale} kind="numbers" />
    </FormShell>
  );
}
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
