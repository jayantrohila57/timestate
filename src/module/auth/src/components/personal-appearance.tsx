import type { ThemeMode } from "@timestate/feature-action-kit";
import type { ReactNode } from "react";

import { ActionKit } from "@timestate/feature-action-kit";
import { FormSection, FormShell } from "@timestate/feature-form-kit/layout";
import { getMessages, getRegionalLocaleProfile } from "@timestate/feature-intl";
import { Badge } from "@timestate/packages-ui/components/badge";
import { Card } from "@timestate/packages-ui/components/card";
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
  const labels = getMessages(locale).AuthPersonal;
  return (
    <FormShell className="w-full max-w-3xl">
      <Card className="rounded-lg p-4">
        <FormSection
          title={labels.theme}
          description={getMessages(locale).AuthSections.themeDescription}
        >
          <div className="flex items-center justify-between gap-3">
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
      </Card>
    </FormShell>
  );
}
export function PersonalLanguage({ locale, languages }: { locale: string; languages: ReactNode }) {
  const labels = getMessages(locale).AuthSections;
  return (
    <FormShell className="w-full max-w-3xl">
      <Card className="rounded-lg p-4">
        <FormSection title={labels.language} description={labels.languageDescription}>
          <nav
            aria-label={labels.language}
            className="flex flex-wrap gap-2 [&_a]:rounded-md [&_a]:border [&_a]:px-3 [&_a]:py-2 [&_a]:text-xs [&_a:hover]:underline [&_a[aria-current=page]]:border-primary [&_a[aria-current=page]]:bg-primary/10 [&_a[aria-current=page]]:font-medium"
          >
            {languages}
          </nav>
        </FormSection>
      </Card>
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
    <FormShell className="w-full max-w-3xl">
      <Card className="rounded-lg p-4">
        <FormSection title={labels[kind]} description={labels[`${kind}Description`]}>
          <DataDetails
            entries={[
              { label: labels[kind], value: information[kind] },
              { label: labels.language, value: profile.locale },
            ]}
          />
        </FormSection>
      </Card>
    </FormShell>
  );
}
