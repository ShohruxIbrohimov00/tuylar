"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { getWebApp, isMiniApp } from "@/lib/telegram";

const BG = "#f4f8fb";
/** Orqaga tugmasi kerak boʻlmagan bosh sahifalar */
const ROOTS = new Set(["/", "/kabinet", "/toylar", "/katalog", "/biznes", "/admin", "/kirish"]);

/**
 * Sayt Telegram ichida ochilganda: ilovani toʻliq ekranga yoyish, sarlavha ranglari va
 * Telegram'ning "orqaga" tugmasi (ichki sahifalarda). Oddiy brauzerda hech narsa qilmaydi.
 */
export function TelegramMiniApp() {
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    const app = getWebApp();
    if (!app || !isMiniApp()) return;
    document.documentElement.dataset.telegram = "true";
    app.ready();
    app.expand();
    if (app.isVersionAtLeast("6.1")) {
      app.setHeaderColor(BG);
      app.setBackgroundColor(BG);
    }
    if (app.isVersionAtLeast("7.10")) app.setBottomBarColor?.(BG);
    // Roʻyxatni pastga tortganda ilova yopilib qolmasin
    if (app.isVersionAtLeast("7.7")) app.disableVerticalSwipes?.();
  }, []);

  useEffect(() => {
    const app = getWebApp();
    if (!app || !isMiniApp() || !app.isVersionAtLeast("6.1")) return;
    const back = () => router.back();
    if (ROOTS.has(pathname)) {
      app.BackButton.hide();
      return;
    }
    app.BackButton.show();
    app.BackButton.onClick(back);
    return () => app.BackButton.offClick(back);
  }, [pathname, router]);

  return null;
}
