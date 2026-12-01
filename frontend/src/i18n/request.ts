import { cookies } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import ru from "../../messages/ru.json";
import uz from "../../messages/uz.json";
import { DEFAULT_LOCALE, isLocale, LOCALE_COOKIE, type Locale } from "./config";

// Tip: ruscha faylda biror kalit yetishmasa, `npm run typecheck` xato beradi
const MESSAGES: Record<Locale, typeof uz> = { uz, ru };

/** Til URL'ga qoʻshilmaydi (backend `/i/...` va `/join/...` havolalarini prefikssiz yasaydi) — cookie'dan olinadi. */
export default getRequestConfig(async () => {
  const saved = (await cookies()).get(LOCALE_COOKIE)?.value;
  const locale = isLocale(saved) ? saved : DEFAULT_LOCALE;
  return { locale, messages: MESSAGES[locale], timeZone: "Asia/Tashkent" };
});
