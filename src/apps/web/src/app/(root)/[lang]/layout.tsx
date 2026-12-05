import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getMessages, setRequestLocale } from "next-intl/server";
import type { ReactNode } from "react";
import { routing } from "@/core/intl/routing";

type LayoutProps = {
  children: ReactNode;
  params: Promise<{ lang: string }>;
};

export const metadata: Metadata = {
  title: "Timestate",
  description: "Timestate",
};

export function generateStaticParams(): Array<{ lang: string }> {
  return routing.locales.map((tag) => ({ lang: tag }));
}

export default async function LangLayout({ children, params }: LayoutProps) {
  const { lang } = await params;

  if (!hasLocale(routing.locales, lang)) {
    notFound();
  }

  setRequestLocale(lang);

  const messages = await getMessages();

  return (
    <html lang={lang}>
      <body>
        <NextIntlClientProvider locale={lang} messages={messages}>
          {children}
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
