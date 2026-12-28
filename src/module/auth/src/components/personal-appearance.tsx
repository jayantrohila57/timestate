import type { ThemeMode } from "@timestate/feature-action-kit";
import type { ReactNode } from "react";

import { ActionKit } from "@timestate/feature-action-kit";
import { FormSection, FormShell } from "@timestate/feature-form-kit/layout";
import { getMessages } from "@timestate/feature-intl";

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
