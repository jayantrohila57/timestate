import { getTranslations } from "next-intl/server";
import { getServerSession } from "@/core/auth/server";
import { Link } from "@/core/intl/navigation";
import { SignOutButton } from "@/shared/auth/sign-out-button";
import { LocaleSwitcher } from "@/shared/locale/locale-switcher";

export default async function HomePage() {
  const t = await getTranslations("Common");
  const tAuth = await getTranslations("Auth");
  const session = await getServerSession();

  return (
    <main>
      <h1>{t("appName")}</h1>
      <p>
        {session ? (
          <>
            {session.user.email}
            <SignOutButton />
          </>
        ) : (
          <>
            <Link href="/auth/sign-up">{tAuth("signUp")}</Link>
            {" · "}
            <Link href="/auth/sign-in">{tAuth("signIn")}</Link>
          </>
        )}
      </p>
      <LocaleSwitcher />
    </main>
  );
}
