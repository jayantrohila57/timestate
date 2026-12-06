import type { TimestateAuth } from "@timestate/feature/auth";
import { headers } from "next/headers";
import { getDeps } from "@/core/runtime/deps";

export function getAuth(): TimestateAuth {
  return getDeps().auth;
}

export async function getServerSession() {
  return getAuth().api.getSession({
    headers: await headers(),
  });
}

export async function signOutOnServer(): Promise<void> {
  await getAuth().api.signOut({
    headers: await headers(),
  });
}
