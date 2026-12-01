// app/layout.tsx — Global shablon fayli

import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Providers } from "./providers";

// Navigatsiya va pastki qism (Footer) importi
import { MainNavbar } from "@/components/layout/MainNavbar";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { Footer } from "@/components/layout/Footer"; // Yangi Footer komponenti ulandi

// Global boshqariladigan modallar importi
import { AuthModal } from "@/components/ui/AuthModal";
import { CityPicker } from "@/components/ui/CityPicker";

export const metadata: Metadata = {
  title: {
    default: "Tuylar.uz — To'y mutaxassislari va joylari",
    template: "%s | Tuylar.uz",
  },
  description:
    "O'zbekistondagi eng yaxshi to'y mutaxassislari va joylari. Fotograf, videograf, toastmaster, to'yxona va boshqa xizmatlar.",
  keywords: [
    "toy", "tuy", "nikoh", "свадьба", "фотограф", "тамада", "banket", "тойхона",
    "tuylar", "tuylar.uz", "uzbekistan wedding",
  ],
  authors: [{ name: "Tuylar.uz" }],
  creator: "Tuylar.uz",
  openGraph: {
    type: "website",
    locale: "uz_UZ",
    alternateLocale: "ru_RU",
    url: "https://tuylar.uz",
    siteName: "Tuylar.uz",
    images: [{ url: "https://tuylar.uz/og-image.jpg", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
  },
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Tuylar.uz",
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport: Viewport = {
  themeColor: "#B8860B",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="uz" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body className="bg-neutral-50/30 text-neutral-800 antialiased min-h-screen flex flex-col">
        <Providers>
          
          {/* Kompyuter ekranlari uchun yuqori menyu (MainNavbar) */}
          <MainNavbar />

          {/* Asosiy kontent qismi */}
          <main className="flex-1 pt-[72px] pb-16 md:pb-0">
            {children}
          </main>

          {/* GLOBAL FOOTER - barcha sahifalar uchun pastki qism */}
          <Footer />

          {/* Mobil ekranlar uchun pastki menyu (MobileBottomNav) */}
          <MobileBottomNav />

          {/* Global boshqariladigan oynalar (Modals) */}
          <AuthModal />
          <CityPicker />

        </Providers>
      </body>
    </html>
  );
}