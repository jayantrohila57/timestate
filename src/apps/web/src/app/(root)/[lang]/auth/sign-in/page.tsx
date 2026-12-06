import { getTranslations } from "next-intl/server";
import { SignInForm } from "@/shared/auth/sign-in-form";

export default async function SignInPage() {
  const t = await getTranslations("Auth");

  return (
    <main>
      <h1>{t("signIn")}</h1>
      <SignInForm />
    </main>
  );
}
