"use client";

import { useTranslations } from "next-intl";
import { type FormEvent, useState } from "react";
import { getAuthClient } from "@/core/auth/client";
import { Link, useRouter } from "@/core/intl/navigation";

export function SignUpForm() {
  const t = useTranslations("Auth");
  const router = useRouter();
  const authClient = getAuthClient();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);
    try {
      const result = await authClient.signUp.email({ name, email, password });
      if (result.error) {
        setError(result.error.message ?? "Sign up failed");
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
        {t("name")}
        <input
          type="text"
          name="name"
          autoComplete="name"
          required
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
      </label>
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
          autoComplete="new-password"
          required
          minLength={8}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </label>
      {error ? <p role="alert">{error}</p> : null}
      <button type="submit" disabled={pending}>
        {t("signUp")}
      </button>
      <p>
        {t("hasAccount")} <Link href="/auth/sign-in">{t("signIn")}</Link>
      </p>
    </form>
  );
}
