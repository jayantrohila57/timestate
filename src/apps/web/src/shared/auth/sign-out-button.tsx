"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { getAuthClient } from "@/core/auth/client";
import { useRouter } from "@/core/intl/navigation";

export function SignOutButton() {
  const t = useTranslations("Auth");
  const router = useRouter();
  const authClient = getAuthClient();
  const [pending, setPending] = useState(false);

  async function onSignOut() {
    setPending(true);
    try {
      await authClient.signOut();
      router.refresh();
      router.push("/");
    } finally {
      setPending(false);
    }
  }

  return (
    <button type="button" disabled={pending} onClick={onSignOut}>
      {t("signOut")}
    </button>
  );
}
