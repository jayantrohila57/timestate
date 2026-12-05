import { getTranslations } from "next-intl/server";
import { LocaleSwitcher } from "@/shared/locale/locale-switcher";

export default async function HomePage() {
  const t = await getTranslations("Common");

  return (
    <main>
      <h1>{t("appName")}</h1>
      <LocaleSwitcher />
    </main>
  );
}
