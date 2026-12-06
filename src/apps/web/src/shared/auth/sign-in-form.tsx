"use client";

import { useTranslations } from "next-intl";
import { type FormEvent, useState } from "react";
import { getAuthClient } from "@/core/auth/client";
import { Link, useRouter } from "@/core/intl/navigation";

export function SignInForm() {
  const t = useTranslations("Auth");
  const router = useRouter();
  const authClient = getAuthClient();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);
    try {
      const result = await authClient.signIn.email({ email, password });
      if (result.error) {
        setError(result.error.message ?? "Sign in failed");
        return;
      }
      router.refresh();
      router.push("/");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit}>
      <label>
        {t("email")}
        <input
          type="email"
          name="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
      </label>
      <label>
        {t("password")}
        <input
          type="password"
          name="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </label>
      {error ? <p role="alert">{error}</p> : null}
      <button type="submit" disabled={pending}>
        {t("signIn")}
      </button>
      <p>
        {t("noAccount")} <Link href="/auth/sign-up">{t("signUp")}</Link>
      </p>
    </form>
  );
}
