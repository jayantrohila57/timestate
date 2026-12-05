"use client";

import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname } from "@/core/intl/navigation";
import { routing } from "@/core/intl/routing";

export function LocaleSwitcher() {
  const locale = useLocale();
  const pathname = usePathname();
  const t = useTranslations("Common");

  return (
    <nav aria-label={t("languageSwitcher")}>
      <ul>
        {routing.locales.map((candidate) => (
          <li key={candidate}>
            {candidate === locale ? (
              <span>{candidate}</span>
            ) : (
              <Link href={pathname} locale={candidate}>
                {candidate}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}
