export const LOCALES = ["uz", "ru"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "uz";
export const LOCALE_COOKIE = "NEXT_LOCALE";

export function isLocale(value: unknown): value is Locale {
  return LOCALES.includes(value as Locale);
}

/** Brauzerda tilni eslab qolish (1 yil). Keyin `router.refresh()` chaqiriladi. */
export function saveLocale(locale: Locale): void {
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax`;
}

/** Foydalanuvchi tilni oʻzi tanlaganmi */
export function hasSavedLocale(): boolean {
  return document.cookie.split("; ").some((part) => part.startsWith(`${LOCALE_COOKIE}=`));
}
