import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { VendorCategory, VenueType, City } from "@/types";
import React from "react";

// Lucide ikonkalari
import {
  Mic,
  Camera,
  Video,
  Smartphone,
  Scissors,
  Music,
  Cake,
  PartyPopper,
  Sparkles,
  Disc,
  Crown,
  Flower,
  Mail,
  Utensils,
  Tent,
  Sun,
  Hotel,
  Trees,
  Warehouse,
  Anchor,
  Building
} from "lucide-react";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// ─── Currency formatting ──────────────────────
export function formatPrice(
  amount: number,
  currency: "UZS" | "USD" = "UZS",
  locale: string = "uz"
): string {
  // Kiruvchi qiymatni raqam ekanligini va bo'sh emasligini tekshirish (Himoya qatlami)
  const safeAmount = typeof amount === "number" && !isNaN(amount) 
    ? amount 
    : (Number(amount) || 0);

  if (currency === "USD") {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(safeAmount);
  }

  // UZS uchun - Har doim bir xil va xavfsiz formatlash (regex yordamida)
  const formatted = safeAmount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return locale === "ru" ? `${formatted} сум` : `${formatted} so'm`;
}

export function formatPriceShort(amount: number): string {
  if (amount >= 1_000_000_000) return `${(amount / 1_000_000_000).toFixed(1)}B`;
  if (amount >= 1_000_000) return `${(amount / 1_000_000).toFixed(0)}M`;
  if (amount >= 1_000) return `${(amount / 1_000).toFixed(0)}K`;
  return String(amount);
}

// ─── Vendor category helpers ──────────────────
export const VENDOR_CATEGORIES: VendorCategory[] = [
  "toastmaster",
  "photographer",
  "videographer",
  "reelsmaker",
  "stylist",
  "cover_band",
  "confectioner",
  "show_program",
  "choreographer",
  "dj",
  "dress",
  "decor",
  "invitation",
];

// React.createElement orqali JSX ishlatmasdan ikonkalarni yaratish
export const VENDOR_CATEGORY_ICONS: Record<VendorCategory, React.ReactNode> = {
  toastmaster: React.createElement(Mic, { size: 18 }),
  photographer: React.createElement(Camera, { size: 18 }),
  videographer: React.createElement(Video, { size: 18 }),
  reelsmaker: React.createElement(Smartphone, { size: 18 }),
  stylist: React.createElement(Scissors, { size: 18 }),
  cover_band: React.createElement(Music, { size: 18 }),
  confectioner: React.createElement(Cake, { size: 18 }),
  show_program: React.createElement(PartyPopper, { size: 18 }),
  choreographer: React.createElement(Sparkles, { size: 18 }),
  dj: React.createElement(Disc, { size: 18 }),
  dress: React.createElement(Crown, { size: 18 }),
  decor: React.createElement(Flower, { size: 18 }),
  invitation: React.createElement(Mail, { size: 18 }),
};

export const VENUE_TYPES: VenueType[] = [
  "restaurant",
  "tent",
  "veranda",
  "hotel",
  "country_club",
  "loft",
  "yacht_club",
  "mansion",
];

// JSX ishlatmasdan tayyorlangan to'y joylari ikonkasi
export const VENUE_TYPE_ICONS: Record<VenueType, React.ReactNode> = {
  restaurant: React.createElement(Utensils, { size: 18 }),
  tent: React.createElement(Tent, { size: 18 }),
  veranda: React.createElement(Sun, { size: 18 }),
  hotel: React.createElement(Hotel, { size: 18 }),
  country_club: React.createElement(Trees, { size: 18 }),
  loft: React.createElement(Warehouse, { size: 18 }),
  yacht_club: React.createElement(Anchor, { size: 18 }),
  mansion: React.createElement(Building, { size: 18 }),
};

export const CITIES: City[] = [
  "toshkent",
  "samarqand",
  "buxoro",
  "namangan",
  "andijon",
  "fargona",
  "navoiy",
  "qashqadaryo",
  "surxondaryo",
  "jizzax",
  "sirdaryo",
  "xorazm",
  "qoraqalpogiston",
];

// ─── Date helpers ─────────────────────────────
export function getDaysUntil(dateStr: string): number {
  const target = new Date(dateStr);
  const now = new Date();
  const diff = target.getTime() - now.getTime();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}

export function formatDate(dateStr: string, locale: string = "uz"): string {
  return new Intl.DateTimeFormat(locale === "uz" ? "uz-UZ" : "ru-RU", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(dateStr));
}

// ─── Rating helpers ───────────────────────────
export function getRatingLabel(rating: number, locale: string = "uz"): string {
  if (rating >= 4.8) return locale === "uz" ? "Ajoyib" : "Отлично";
  if (rating >= 4.5) return locale === "uz" ? "Juda yaxshi" : "Очень хорошо";
  if (rating >= 4.0) return locale === "uz" ? "Yaxshi" : "Хорошо";
  if (rating >= 3.5) return locale === "uz" ? "O'rtacha" : "Нормально";
  return locale === "uz" ? "Qoniqarli" : "Удовлетворительно";
}

// ─── Phone mask ───────────────────────────────
export function maskPhone(phone: string): string {
  return phone.replace(/(\+998\s?\d{2})\s?(\d{3})\s?(\d{2})\s?(\d{2})/, "$1 *** ** $4");
}

// ─── Slug helpers ─────────────────────────────
export function generateSlug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .trim();
}

// ─── Local storage (with SSR guard) ──────────
export const storage = {
  get: <T>(key: string): T | null => {
    if (typeof window === "undefined") return null;
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : null;
    } catch {
      return null;
    }
  },
  set: <T>(key: string, value: T): void => {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {}
  },
  remove: (key: string): void => {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.removeItem(key);
    } catch {}
  },
};