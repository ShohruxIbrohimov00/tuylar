/**
 * Pul, sana va telefon. Intl ishlatilmaydi: brauzerlarda oʻzbekcha oy nomlari har xil (yoki yoʻq),
 * server va brauzerda natija bir xil boʻlishi ham kerak.
 */
import type { Locale } from "@/i18n/config";

const NBSP = " ";

const UNITS: Record<Locale, { som: string; mln: string; mlrd: string }> = {
  uz: { som: "soʻm", mln: "mln", mlrd: "mlrd" },
  ru: { som: "сум", mln: "млн", mlrd: "млрд" },
};

export function formatNumber(value: number): string {
  return String(Math.round(value)).replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
}

/** 45000000 → "45 000 000 soʻm" */
export function formatSom(value: number, locale: Locale = "uz"): string {
  return `${formatNumber(value)}${NBSP}${UNITS[locale].som}`;
}

/** Katta sarlavhalar uchun: 45500000 → "45,5 mln soʻm". Aniq summa roʻyxatlarda formatSom bilan. */
export function formatSomShort(value: number, locale: Locale = "uz"): string {
  const abs = Math.abs(value);
  const units = UNITS[locale];
  const short = (n: number, unit: string) =>
    `${String(Math.round(n * 10) / 10).replace(".", ",")}${NBSP}${unit}${NBSP}${units.som}`;
  if (abs >= 1_000_000_000) return short(value / 1_000_000_000, units.mlrd);
  if (abs >= 1_000_000) return short(value / 1_000_000, units.mln);
  return formatSom(value, locale);
}

const MONTHS: Record<Locale, string[]> = {
  uz: ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"],
  ru: ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"],
};

/** 0..11 → oy nomi (bosh harf bilan emas) */
export function monthName(index: number, locale: Locale): string {
  return MONTHS[locale][index];
}

const WEEKDAYS: Record<Locale, string[]> = {
  uz: ["yakshanba", "dushanba", "seshanba", "chorshanba", "payshanba", "juma", "shanba"],
  ru: ["воскресенье", "понедельник", "вторник", "среда", "четверг", "пятница", "суббота"],
};

/** Hafta kunlarining qisqa nomlari, dushanbadan boshlab */
export const WEEKDAYS_SHORT: Record<Locale, string[]> = {
  uz: ["Du", "Se", "Ch", "Pa", "Ju", "Sh", "Ya"],
  ru: ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"],
};

/** "2027-09-20" ni vaqt zonasiga bogʻlanmasdan ajratadi (`new Date(iso)` kunni surib yuborishi mumkin) */
function parts(iso: string) {
  const [year, month, day] = iso.split("-").map(Number);
  return { year, month, day, weekday: new Date(Date.UTC(year, month - 1, day)).getUTCDay() };
}

/** uz: "2027-yil 20-sentabr" · ru: "20 сентября 2027" */
export function formatDate(iso: string, locale: Locale): string {
  const { year, month, day } = parts(iso);
  const name = MONTHS[locale][month - 1];
  return locale === "uz" ? `${year}-yil ${day}-${name}` : `${day} ${name} ${year}`;
}

/** Sana va hafta kuni */
export function formatDateLong(iso: string, locale: Locale): string {
  return `${formatDate(iso, locale)}, ${WEEKDAYS[locale][parts(iso).weekday]}`;
}

/** uz: "20-sentabr" · ru: "20 сентября" */
export function formatDayMonth(iso: string, locale: Locale): string {
  const { month, day } = parts(iso);
  return `${day}${locale === "uz" ? "-" : " "}${MONTHS[locale][month - 1]}`;
}

/** Tor katak uchun: "20-sen" · "20 сен" */
export function formatDayMonthShort(iso: string, locale: Locale): string {
  const { month, day } = parts(iso);
  return `${day}${locale === "uz" ? "-" : " "}${MONTHS[locale][month - 1].slice(0, 3)}`;
}

/** Backend vaqtni "18:00:00" qaytaradi */
export function formatTime(value: string): string {
  return value.slice(0, 5);
}

/** Soniya → "0:45", "58:05" (taymerlar uchun, til tanlamaydi) */
export function formatDuration(seconds: number): string {
  const total = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

/** Maydonga yozilayotgan 9 ta raqam: "901234567" → "90 123 45 67" */
export function formatPhoneLocal(digits: string): string {
  return [digits.slice(0, 2), digits.slice(2, 5), digits.slice(5, 7), digits.slice(7, 9)]
    .filter(Boolean)
    .join(" ");
}
