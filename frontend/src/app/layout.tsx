import type { Metadata, Viewport } from "next";
import { Manrope, Urbanist } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import Script from "next/script";
import "./globals.css";

// Asosiy shrift. latin: oʻ, gʻ (U+02BB)
const urbanist = Urbanist({
  variable: "--font-urbanist",
  subsets: ["latin", "latin-ext"],
});

// Faqat kirill (rus tili) uchun zaxira
const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["cyrillic"],
  preload: false,
});

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  return { title: { default: t("title"), template: "%s | Tuylar.uz" }, description: t("description") };
}

// Kattalashtirish (zoom) ataylab cheklanmagan
export const viewport: Viewport = {
  themeColor: "#f4f8fb",
  viewportFit: "cover",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const locale = await getLocale();
  return (
    <html lang={locale} className={`${urbanist.variable} ${manrope.variable}`}>
      <body className="min-h-dvh">
        <NextIntlClientProvider>{children}</NextIntlClientProvider>
        {/* Telegram Mini App: oddiy brauzerda initData boʻsh boʻladi va hech narsa qilmaydi */}
        <Script src="https://telegram.org/js/telegram-web-app.js?59" strategy="beforeInteractive" />
      </body>
    </html>
  );
}
