import type { ReactNode } from "react";

/** `<html>` and next-intl providers are in `(root)/[lang]/layout.tsx`. */
export default function RootGroupLayout({ children }: { children: ReactNode }) {
  return children;
}
