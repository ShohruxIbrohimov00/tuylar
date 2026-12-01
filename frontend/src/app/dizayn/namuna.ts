/**
 * FAQAT DIZAYN NAMUNASI uchun matn va raqamlar. Ilova sahifalari bu fayldan foydalanmaydi:
 * haqiqiy sahifalar maʼlumotni backend API dan oladi.
 */
import type { RsvpState } from "@/components/app/rsvp-badge";

export const user = { name: "Zuhra", role: "Kelin" };

export const wedding = {
  couple: "Zuhra va Shohrux",
  date: "2027-yil 20-sentabr, dushanba",
  shortDate: "20-sentabr",
  time: "18:00",
  venue: "Oqsaroy toʻyxonasi",
  city: "Toshkent shahri",
  guestEstimate: 250,
  daysLeft: 293,
};

export const helper = { name: "Madina Karimova", role: "Toʻy tashkilotchisi", phone: "+998000000000" };

export const money = { total: 100_000_000, expected: 78_500_000, paid: 32_000_000, remaining: 46_500_000 };

export const categories = [
  { name: "Toʻyxona va banket", limit: 55_000_000, expected: 52_000_000, paid: 20_000_000 },
  { name: "Foto va video", limit: 10_000_000, expected: 12_500_000, paid: 5_000_000 },
  { name: "Libos va kostyum", limit: 15_000_000, expected: 9_000_000, paid: 7_000_000 },
  { name: "Boshlovchi va musiqa", limit: 8_000_000, expected: 5_000_000, paid: 0 },
];

export const tasks = [
  { title: "Toʻyxonani band qiling", due: "2026-yil 14-dekabrgacha" },
  { title: "Fotograf va videografni band qiling", due: "2027-yil 11-yanvargacha" },
  { title: "Boshlovchini tanlang", due: "2027-yil 22-fevralgacha" },
];

export const guestStats = { attendingPeople: 186, noResponse: 41, declined: 9, total: 124 };

export const guests: { name: string; group: string; state: RsvpState; people?: number }[] = [
  { name: "Akmal Karimov", group: "Kuyov qarindoshlari", state: "attending", people: 4 },
  { name: "Dilnoza Yusupova", group: "Kelin dugonalari", state: "attending", people: 1 },
  { name: "Rustam Aliyev", group: "Ishxona", state: "none" },
  { name: "Gulchehra xola", group: "Kelin qarindoshlari", state: "maybe" },
  { name: "Sardor Toʻxtayev", group: "Mahalla", state: "declined" },
  { name: "Nodira Rahimova", group: "Kuyov qarindoshlari", state: "none" },
];
