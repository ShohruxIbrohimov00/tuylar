/** Kirishdan keyin qaytiladigan yoʻl. Faqat shu saytdagi yoʻl qabul qilinadi (open redirect'dan himoya). */
export const DEFAULT_AFTER_LOGIN = "/kabinet";

export function safeNext(value: unknown): string {
  if (typeof value !== "string" || !value.startsWith("/")) return DEFAULT_AFTER_LOGIN;
  const base = "http://local.invalid";
  const url = new URL(value, base);
  // "//evil.com" va "/\\evil.com" boshqa saytga olib ketadi
  if (url.origin !== base || url.pathname === "/kirish" || url.pathname.startsWith("//")) return DEFAULT_AFTER_LOGIN;
  return url.pathname + url.search + url.hash;
}
