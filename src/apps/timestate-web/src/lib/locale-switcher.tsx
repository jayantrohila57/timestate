import type { SupportedLocale } from "@timestate/feature-intl";

import { useLocation, useNavigate } from "@tanstack/react-router";
import { Check, ChevronDown, Languages } from "lucide-react";
import { useState } from "react";
import { useTranslations } from "use-intl";

import {
  isSupportedLocale,
  saveDeviceDisplayPreferences,
  supportedLocales,
} from "@timestate/feature-intl";
import { useUiActionBindings } from "@timestate/feature-shell-kit";
import { useUploaderLocaleBlocked } from "@timestate/feature-uploader-kit/queue-provider";
import { useReportPreferenceChange } from "@timestate/module-activity/client";
import { Button } from "@timestate/packages-ui/components/button";
import {
  Popover,
  PopoverPopup,
  PopoverTitle,
  PopoverTrigger,
} from "@timestate/packages-ui/components/popover";

import { authScope } from "@/lib/auth-scope";

export function localeSwitchHref(href: string, current: SupportedLocale, next: SupportedLocale) {
  const prefix = `/${current}`;
  if (
    href !== prefix &&
    !href.startsWith(`${prefix}/`) &&
    !href.startsWith(`${prefix}?`) &&
    !href.startsWith(`${prefix}#`)
  )
    return null;
  return `/${next}${href.slice(prefix.length)}`;
}

export function useLocaleChange(locale: SupportedLocale, actorId: string) {
  const blocked = useUploaderLocaleBlocked();
  const location = useLocation();
  const navigate = useNavigate();
  const activity = useReportPreferenceChange(authScope(locale, actorId));
  const changeLocale = (next: SupportedLocale) => {
    if (blocked || next === locale || !isSupportedLocale(next)) return false;
    const href = localeSwitchHref(location.href, locale, next);
    if (!href) return false;
    saveDeviceDisplayPreferences(next);
    activity.mutate({
      query: {},
      params: {},
      body: { category: next.split("-")[0] === locale.split("-")[0] ? "region" : "language" },
    });
    void navigate({ href });
    return true;
  };
  return { blocked, changeLocale };
}

export function LocaleSwitcher({ locale, actorId }: { locale: SupportedLocale; actorId: string }) {
  const { blocked, changeLocale } = useLocaleChange(locale, actorId);
  const t = useTranslations("AuthSections");
  const upload = useTranslations("Web.uploadQueue");
  const actions = supportedLocales.map((next) => {
    const [language, region] = next.split("-");
    const name = new Intl.DisplayNames([next], { type: "language" }).of(language ?? "en");
    const country = new Intl.DisplayNames([next], { type: "region" }).of(region ?? "IN");
    return {
      id: `ui.language.${next.toLowerCase()}` as const,
      label: `${t("language")}: ${name} · ${country}`,
      keywords: [next],
      scope: "global" as const,
      exposure: "searchable" as const,
      canRun: () =>
        blocked
          ? { enabled: false as const, reason: upload("working") }
          : { enabled: true as const },
      run: () => {
        changeLocale(next);
      },
    };
  });
  const invoke = useUiActionBindings(actions);
  return (
    <LocaleSwitcherControl
      locale={locale}
      blocked={blocked}
      onChange={(next) => {
        if (blocked || next === locale) return false;
        void invoke(`ui.language.${next.toLowerCase()}`).catch(() => undefined);
        return true;
      }}
    />
  );
}

export function LocaleSwitcherControl({
  locale,
  blocked,
  onChange,
}: {
  locale: SupportedLocale;
  blocked: boolean;
  onChange: (next: SupportedLocale) => boolean;
}) {
  const t = useTranslations("AuthSections");
  const q = useTranslations("Web.uploadQueue");
  const upload = useTranslations("Web.uploadSheet");
  const [open, setOpen] = useState(false);
  const [language] = locale.split("-");
  const current = new Intl.DisplayNames([locale], { type: "language" }).of(language ?? "en");
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            variant="outline"
            size="icon"
            className="lg:w-auto lg:gap-1.5 lg:px-2"
            aria-label={`${t("language")} · ${current} (${locale})`}
          >
            <Languages aria-hidden className="size-4" />
            <bdi className="hidden max-w-20 truncate text-xs lg:block">{current}</bdi>
            <ChevronDown aria-hidden className="hidden size-3 lg:block" />
          </Button>
        }
      />
      <PopoverPopup
        align="end"
        className="w-64 max-w-[calc(100vw-1rem)] [&_[data-slot=popover-viewport]]:min-w-0 [&_[data-slot=popover-viewport]]:py-2 [&_[data-slot=popover-viewport]]:[--viewport-inline-padding:--spacing(2)]"
      >
        <PopoverTitle className="px-2 py-1.5 text-sm">{t("languageRegion")}</PopoverTitle>
        {blocked && (
          <p role="status" className="px-2 pb-1 text-xs text-muted-foreground">
            {upload("title")}: {q("working")}
          </p>
        )}
        <fieldset aria-label={t("language")} className="grid min-w-0 gap-0.5">
          {supportedLocales.map((next) => {
            const [language, region] = next.split("-");
            const name = new Intl.DisplayNames([next], { type: "language" }).of(language ?? "en");
            const country = new Intl.DisplayNames([next], { type: "region" }).of(region ?? "IN");
            return (
              <Button
                key={next}
                variant="ghost"
                size="sm"
                className="grid h-auto min-h-11 w-full min-w-0 grid-cols-[minmax(0,1fr)_auto_1rem] gap-2 whitespace-normal px-2 py-1.5 text-start sm:min-h-9 pointer-coarse:min-h-11 aria-pressed:bg-accent"
                aria-label={`${name} · ${country} (${next})`}
                aria-pressed={next === locale}
                disabled={blocked}
                onClick={() => {
                  if (next === locale || onChange(next)) setOpen(false);
                }}
              >
                <bdi className="min-w-0 break-words text-sm leading-tight">
                  {name} · {country}
                </bdi>
                <bdi dir="ltr" className="whitespace-nowrap text-xs text-muted-foreground">
                  {next}
                </bdi>
                <Check
                  aria-hidden
                  className={`size-4 ${next === locale ? "text-primary" : "invisible"}`}
                />
              </Button>
            );
          })}
        </fieldset>
      </PopoverPopup>
    </Popover>
  );
}
