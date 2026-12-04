/** Backend manzili (yoʻlsiz). Production'da NEXT_PUBLIC_API_URL build paytida berilishi shart. */
const PUBLIC_API = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8100").replace(/\/+$/, "");

/**
 * Serverda (SSR, generateMetadata) Docker ichki tarmogʻi orqali: `API_INTERNAL_URL=http://api:8000`.
 * Brauzerda doim ommaviy manzil.
 */
export const API_ORIGIN =
  typeof window === "undefined" && process.env.API_INTERNAL_URL
    ? process.env.API_INTERNAL_URL.replace(/\/+$/, "")
    : PUBLIC_API;

/** Soʻrov tili: sahifaning <html lang> qiymati */
export function requestLanguage(): string {
  return typeof document === "undefined" ? "uz" : document.documentElement.lang || "uz";
}
