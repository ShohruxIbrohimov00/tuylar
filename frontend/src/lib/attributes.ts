import type { Schemas } from "@/lib/api/client";

/** Bo'limga xos xususiyatlar (janr, avtopark, tort qavatlari...) — ta'riflar `GET /categories` dan. */
export type AttrDef = Schemas["CategoryAttributeOut"];
export type CategoryFull = Schemas["app__modules__reference__schemas__CategoryOut"];
export type ProfileLayout = CategoryFull["profileLayout"];
export type AttrValues = Record<string, unknown>;

type L = { uz: string; ru: string };
export const pick = (l: L | null | undefined, locale: string) => (l ? (locale === "ru" ? l.ru : l.uz) : "");

export function defsFor(category: CategoryFull | undefined, scope: "vendor" | "service"): AttrDef[] {
  return (category?.attributes ?? []).filter((a) => a.scope === scope);
}

/** Qiymatni o'qiladigan ko'rinishga keltiradi: tanlovlar nomi, son + birlik, ha/yo'q. Bo'sh bo'lsa null. */
export function formatAttr(def: AttrDef, value: unknown, locale: string, yes: string, no: string): string | string[] | null {
  if (value === undefined || value === null || value === "") return null;
  const label = (v: string) => pick(def.options.find((o) => o.value === v)?.label, locale) || v;
  switch (def.type) {
    case "select":
      return typeof value === "string" ? label(value) : null;
    case "multiselect":
      return Array.isArray(value) && value.length ? value.map((v) => label(String(v))) : null;
    case "number":
      return typeof value === "number" ? `${value.toLocaleString(locale === "ru" ? "ru-RU" : "uz-UZ")}${def.unit ? ` ${pick(def.unit, locale)}` : ""}` : null;
    case "bool":
      return typeof value === "boolean" ? (value ? yes : no) : null;
    case "text":
      return typeof value === "string" && value.trim() ? value : null;
    case "links":
      return Array.isArray(value) && value.length ? value.map(String) : null;
    default:
      return null;
  }
}

/** Kartada ko'rsatiladigan qisqa belgilar: filtrlanadigan tanlovlar/sonlarning birinchi qiymatlari. */
export function highlights(category: CategoryFull | undefined, values: AttrValues | undefined, locale: string, max = 3): string[] {
  if (!category || !values) return [];
  const out: string[] = [];
  for (const def of defsFor(category, "vendor")) {
    if (!def.filterable || def.type === "bool" || def.type === "links" || def.type === "text") continue;
    const f = formatAttr(def, values[def.key], locale, "", "");
    if (!f) continue;
    out.push(...(Array.isArray(f) ? f.slice(0, 2) : [f]));
    if (out.length >= max) break;
  }
  return out.slice(0, max);
}
