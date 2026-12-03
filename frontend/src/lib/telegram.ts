/**
 * Telegram Mini App (WebApp) bilan ishlash. Skript ildiz layout'da yuklanadi
 * (https://telegram.org/js/telegram-web-app.js). Oddiy brauzerda `initData` bo'sh bo'ladi.
 */

type TelegramButton = {
  show(): void;
  hide(): void;
  onClick(cb: () => void): void;
  offClick(cb: () => void): void;
};

export type TelegramWebApp = {
  initData: string;
  version: string;
  platform: string;
  colorScheme: "light" | "dark";
  ready(): void;
  expand(): void;
  close(): void;
  isVersionAtLeast(version: string): boolean;
  setHeaderColor(color: string): void;
  setBackgroundColor(color: string): void;
  setBottomBarColor?(color: string): void;
  disableVerticalSwipes?(): void;
  requestContact?(cb?: (shared: boolean) => void): void;
  openTelegramLink(url: string): void;
  openLink(url: string): void;
  BackButton: TelegramButton;
  HapticFeedback?: { impactOccurred(style: "light" | "medium" | "heavy"): void; notificationOccurred(type: "success" | "error" | "warning"): void };
};

declare global {
  interface Window {
    Telegram?: { WebApp?: TelegramWebApp };
  }
}

export function getWebApp(): TelegramWebApp | null {
  if (typeof window === "undefined") return null;
  return window.Telegram?.WebApp ?? null;
}

const INIT_KEY = "tg-init-data";

/**
 * Telegram imzolagan ishga tushirish maʼlumoti. Skript hali yuklanmagan boʻlsa ham ishlaydi:
 * Telegram uni URL hash'ida (`#tgWebAppData=...`) beradi; sahifalar orasida sessionStorage'da saqlanadi.
 */
export function getInitData(): string | null {
  if (typeof window === "undefined") return null;
  const fromScript = getWebApp()?.initData;
  if (fromScript) return fromScript;
  try {
    const hash = new URLSearchParams(window.location.hash.slice(1)).get("tgWebAppData");
    if (hash) {
      sessionStorage.setItem(INIT_KEY, hash);
      return hash;
    }
    return sessionStorage.getItem(INIT_KEY);
  } catch {
    return null;
  }
}

export function isMiniApp(): boolean {
  return getInitData() !== null;
}

/** t.me havolasini ochish: Mini App ichida Telegram'ning o'zi, brauzerda yangi oyna */
export function openTelegramLink(url: string): void {
  const app = getWebApp();
  if (app && isMiniApp()) {
    app.openTelegramLink(url);
    return;
  }
  window.open(url, "_blank", "noopener");
}

/** Telefon raqamni ulashish oynasi (Mini App, Bot API 6.9+). Raqam botga keladi va backend saqlaydi. */
export function requestContact(): Promise<boolean> {
  const app = getWebApp();
  if (!app?.requestContact || !app.isVersionAtLeast("6.9")) return Promise.resolve(false);
  return new Promise((resolve) => app.requestContact!((shared) => resolve(shared)));
}
