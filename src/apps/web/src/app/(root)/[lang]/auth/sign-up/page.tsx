import { getTranslations } from "next-intl/server";
import { SignUpForm } from "@/shared/auth/sign-up-form";

export default async function SignUpPage() {
  const t = await getTranslations("Auth");

  return (
    <main>
      <h1>{t("signUp")}</h1>
      <SignUpForm />
    </main>
  );
}
