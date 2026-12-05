import type { ReactNode } from "react";

/** Locale UI lives under `app/(root)/[lang]/`. */
export default function AppLayout({ children }: { children: ReactNode }) {
  return children;
}
