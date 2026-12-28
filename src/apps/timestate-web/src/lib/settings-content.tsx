import { useLocation, useNavigate } from "@tanstack/react-router";
import { useTranslations } from "use-intl";

import {
  type SettingsLeafPath,
  ShellPageEmptyState,
  useShellTheme,
} from "@timestate/feature-shell-kit";
import {
  PersonalCurrencyFormats,
  PersonalLanguageRegion,
  PersonalPreferences,
} from "@timestate/module-auth/client";
import {
  routeHref,
  settingsDialogItems,
  urlLocales,
  urlRegistry,
} from "@timestate/packages-config/url-registry";

/** Composition adapter for modal-only Settings preferences. */
export function SettingsContent({ page, locale }: { page: SettingsLeafPath; locale: string }) {
  const t = useTranslations("AuthSections");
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
  if (page === settingsDialogItems.usage.id || page === settingsDialogItems.storage.id)
    return <ShellPageEmptyState title={t("comingSoon")} description={t("comingSoonDescription")} />;
  return null;
}
