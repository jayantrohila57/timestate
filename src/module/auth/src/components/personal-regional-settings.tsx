import type {
  DisplayPreferenceOverrides,
  DisplayPreferences,
  SupportedLocale,
} from "@timestate/feature-intl";
import type { ReactNode } from "react";

import { MenuSelectField } from "@timestate/feature-field-kit";
import { FormSection, FormShell } from "@timestate/feature-form-kit/layout";
import { getMessages, getRegionalLocaleProfile, supportedLocales } from "@timestate/feature-intl";
import { Button } from "@timestate/packages-ui/components/button";

type RegionalSettingsProps = {
  locale: string;
  preferences: DisplayPreferences;
  onPreferenceChange: (patch: Partial<DisplayPreferenceOverrides>) => void;
};
type Choice = { value: string; label: string };
function SettingRow({
  label,
  description,
  children,
}: {
  label: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 px-3 py-2.5">
      <span className="grid min-w-0 flex-1 gap-0.5">
        <span className="text-xs font-medium">{label}</span>
        {description && <span className="text-xs text-muted-foreground">{description}</span>}
      </span>
      {children}
    </div>
  );
}
function ChoiceControl({
  label,
  value,
  options,
  onChange,
  disabled,
}: {
  label: string;
  value: string;
  options: Choice[];
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  return (
    <MenuSelectField
      label={label}
      hideLabel
      className="w-full max-w-56"
      value={value || null}
      options={options.filter((option) => option.value !== "")}
      placeholder={options.find((option) => option.value === "")?.label}
      onValueChange={(next) => onChange(next ?? "")}
      disabled={disabled}
      compact
    />
  );
}
const groupClass = "divide-y overflow-hidden rounded-md border bg-muted/15";
function withAutomatic(label: string, opts: Choice[]): Choice[] {
  return [{ value: "", label }, ...opts];
}
const boolChoice = (value: boolean | undefined) => (value === undefined ? "" : String(value));
const parseBool = (value: string) => (value === "" ? undefined : value === "true");
const currencyCodes = [
  "INR",
  "USD",
  "EUR",
  "GBP",
  "AED",
  "CAD",
  "AUD",
  "JPY",
  "SGD",
  "SAR",
  "CHF",
  "CNY",
];
const zones = [
  "Asia/Kolkata",
  "UTC",
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "Europe/London",
  "Europe/Paris",
  "Asia/Dubai",
  "Asia/Singapore",
  "Asia/Tokyo",
  "Australia/Sydney",
];
const sampleDate = new Date("2026-12-29T13:30:00Z");

export function PersonalLanguageRegion({
  locale,
  preferences,
  onPreferenceChange,
  onLocaleChange,
  localeChangeBlocked = false,
}: RegionalSettingsProps & {
  onLocaleChange: (locale: SupportedLocale) => void;
  localeChangeBlocked?: boolean;
}) {
  const labels = getMessages(locale).AuthSections;
  const profile = getRegionalLocaleProfile(locale);
  const language = profile.locale.split("-")[0] ?? "en";
  const region = profile.region;
  const languages = [...new Set(supportedLocales.map((item) => item.split("-")[0] ?? "en"))];
  const regionalLocales = supportedLocales.filter((item) => item.startsWith(`${language}-`));
  const languageNames = new Intl.DisplayNames([locale], { type: "language" });
  const regionNames = new Intl.DisplayNames([locale], { type: "region" });
  const automatic = labels.displayLocaleDefault;
  const changeLanguage = (next: string) => {
    const match =
      supportedLocales.find((item) => item === `${next}-${region}`) ??
      supportedLocales.find((item) => item.startsWith(`${next}-`));
    if (match) onLocaleChange(match);
  };
  const zoneOptions = Array.from(
    new Set([profile.timeZone, ...(preferences.timeZone ? [preferences.timeZone] : []), ...zones]),
  );
  return (
    <FormShell className="w-full min-w-0 gap-3">
      <p className="text-xs text-muted-foreground">{labels.displayDeviceOnly}</p>
      <FormSection title={labels.languageRegion} description={labels.languageRegionDescription}>
        {localeChangeBlocked && (
          <p role="status" className="text-xs text-muted-foreground">
            {getMessages(locale).Web.uploadSheet.title}:{" "}
            {getMessages(locale).Web.uploadQueue.working}
          </p>
        )}
        <div className={groupClass}>
          <SettingRow label={labels.language} description={labels.languageDescription}>
            <ChoiceControl
              label={labels.language}
              value={language}
              options={languages.map((code) => ({
                value: code,
                label: languageNames.of(code) ?? code,
              }))}
              onChange={changeLanguage}
              disabled={localeChangeBlocked}
            />
          </SettingRow>
          <SettingRow label={labels.region} description={labels.regionDescription}>
            <ChoiceControl
              label={labels.region}
              value={profile.locale}
              options={regionalLocales.map((item) => ({
                value: item,
                label: regionNames.of(getRegionalLocaleProfile(item).region) ?? item,
              }))}
              onChange={(next) => {
                const match = regionalLocales.find((item) => item === next);
                if (match) onLocaleChange(match);
              }}
              disabled={localeChangeBlocked || regionalLocales.length < 2}
            />
          </SettingRow>
          <SettingRow label={labels.displayTimeZone}>
            <ChoiceControl
              label={labels.displayTimeZone}
              value={preferences.timeZone ?? ""}
              options={withAutomatic(
                `${automatic} · ${profile.timeZone}`,
                zoneOptions.map((zone) => ({ value: zone, label: zone.replaceAll("_", " ") })),
              )}
              onChange={(value) => onPreferenceChange({ timeZone: value || undefined })}
            />
          </SettingRow>
        </div>
      </FormSection>
    </FormShell>
  );
}

export function PersonalCurrencyFormats({
  locale,
  preferences,
  onPreferenceChange,
}: RegionalSettingsProps) {
  const labels = getMessages(locale).AuthSections;
  const profile = getRegionalLocaleProfile(locale);
  const automatic = labels.displayLocaleDefault;
  const currency = preferences.currency ?? profile.currency;
  const currencyNames = new Intl.DisplayNames([locale], { type: "currency" });
  const exampleCurrency = new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    currencyDisplay: preferences.currencyDisplay ?? "symbol",
    useGrouping: preferences.useGrouping ?? true,
  }).format(1234567.89);
  const exampleDate = new Intl.DateTimeFormat(locale, {
    dateStyle: preferences.dateStyle ?? "medium",
    timeStyle: "short",
    timeZone: preferences.timeZone ?? profile.timeZone,
    hour12: preferences.hour12 ?? true,
  }).format(sampleDate);
  const exampleNumber = new Intl.NumberFormat(locale, {
    useGrouping: preferences.useGrouping ?? true,
  }).format(1234567.89);
  const dateStyles = [
    { value: "short", label: labels.displayShort },
    { value: "medium", label: labels.displayMedium },
    { value: "long", label: labels.displayLong },
  ];
  const currencyStyles = [
    { value: "symbol", label: labels.displayCurrencySymbol },
    { value: "code", label: labels.displayCurrencyCode },
    { value: "name", label: labels.displayCurrencyName },
  ];
  return (
    <FormShell className="w-full min-w-0 gap-3">
      <p className="text-xs text-muted-foreground">{labels.displayDeviceOnly}</p>
      <FormSection title={labels.currency} description={labels.displayCurrencyNotice}>
        <div className={groupClass}>
          <SettingRow label={labels.currency}>
            <ChoiceControl
              label={labels.currency}
              value={preferences.currency ?? ""}
              options={withAutomatic(
                `${automatic} · ${profile.currency}`,
                Array.from(new Set([currency, ...currencyCodes])).map((code) => ({
                  value: code,
                  label: `${code} · ${currencyNames.of(code) ?? code}`,
                })),
              )}
              onChange={(value) => onPreferenceChange({ currency: value || undefined })}
            />
          </SettingRow>
          <SettingRow label={labels.displayCurrencyStyle}>
            <ChoiceControl
              label={labels.displayCurrencyStyle}
              value={preferences.currencyDisplay ?? ""}
              options={withAutomatic(automatic, currencyStyles)}
              onChange={(value) => {
                if (value === "" || value === "symbol" || value === "code" || value === "name")
                  onPreferenceChange({ currencyDisplay: value || undefined });
              }}
            />
          </SettingRow>
          <SettingRow label={labels.displayPreview}>
            <span className="text-xs tabular-nums" dir="auto">
              {exampleCurrency}
            </span>
          </SettingRow>
        </div>
      </FormSection>
      <FormSection title={labels.dateTime} description={labels.dateTimeDescription}>
        <div className={groupClass}>
          <SettingRow label={labels.displayDateStyle}>
            <ChoiceControl
              label={labels.displayDateStyle}
              value={preferences.dateStyle ?? ""}
              options={withAutomatic(automatic, dateStyles)}
              onChange={(value) => {
                if (value === "" || value === "short" || value === "medium" || value === "long")
                  onPreferenceChange({ dateStyle: value || undefined });
              }}
            />
          </SettingRow>
          <SettingRow label={labels.displayHourCycle}>
            <ChoiceControl
              label={labels.displayHourCycle}
              value={boolChoice(preferences.hour12)}
              options={withAutomatic(automatic, [
                { value: "true", label: labels.displayHour12 },
                { value: "false", label: labels.displayHour24 },
              ])}
              onChange={(value) => onPreferenceChange({ hour12: parseBool(value) })}
            />
          </SettingRow>
          <SettingRow label={labels.displayPreview}>
            <span className="text-xs tabular-nums" dir="auto">
              {exampleDate}
            </span>
          </SettingRow>
        </div>
      </FormSection>
      <FormSection title={labels.numbers} description={labels.numbersDescription}>
        <div className={groupClass}>
          <SettingRow label={labels.displayNumberGrouping}>
            <ChoiceControl
              label={labels.displayNumberGrouping}
              value={boolChoice(preferences.useGrouping)}
              options={withAutomatic(automatic, [
                { value: "true", label: labels.displayGroupingOn },
                { value: "false", label: labels.displayGroupingOff },
              ])}
              onChange={(value) => onPreferenceChange({ useGrouping: parseBool(value) })}
            />
          </SettingRow>
          <SettingRow label={labels.displayPreview}>
            <span className="text-xs tabular-nums" dir="auto">
              {exampleNumber}
            </span>
          </SettingRow>
        </div>
      </FormSection>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="w-fit"
        onClick={() =>
          onPreferenceChange({
            currency: undefined,
            currencyDisplay: undefined,
            dateStyle: undefined,
            hour12: undefined,
            useGrouping: undefined,
          })
        }
      >
        {automatic}
      </Button>
    </FormShell>
  );
}
