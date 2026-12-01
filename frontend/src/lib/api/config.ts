/** Backend manzili (yoʻlsiz). Production'da NEXT_PUBLIC_API_URL build paytida berilishi shart. */
export const API_ORIGIN = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8100").replace(/\/+$/, "");

/** Soʻrov tili: sahifaning <html lang> qiymati */
export function requestLanguage(): string {
  return typeof document === "undefined" ? "uz" : document.documentElement.lang || "uz";
}
