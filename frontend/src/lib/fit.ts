import type { Schemas } from "@/lib/api/client";
import { SLOTS, type Slot } from "@/lib/slots";

export type Vendor = Schemas["VendorDetail"];

/** Toʻy shartlari: sana, kun qismi, mehmon soni, viloyat */
export type FitContext = {
  guests: number;
  date: string;
  slot: Slot | "";
  regionId: number | null;
};

export type Reason =
  | "fits"
  | "tooBig"
  | "tooSmall"
  | "free"
  | "busy"
  | "cheapest"
  | "pricier"
  | "topRated"
  | "noRating"
  | "nearby"
  | "otherRegion"
  | "verified";

export type Verdict = {
  /** 0–100: berilgan shartlar boʻyicha qanchalik mos */
  score: number;
  /** Mos kelmaydi (sigʻmaydi yoki band): eng mosi boʻla olmaydi */
  blocked: boolean;
  pros: Reason[];
  cons: Reason[];
  total: number | null;
};

const PER_HEAD = ["person", "portion"];

/** Taxminiy umumiy narx: toʻyxona — kishi boshiga × mehmon; boshqalar — eng arzon faol xizmat × miqdor */
export function estimateTotal(v: Vendor, guests: number): number | null {
  if (v.venue?.pricePerPersonFrom) return guests > 0 ? v.venue.pricePerPersonFrom * guests : null;
  const options = v.services
    .filter((s) => s.isActive && s.price)
    .map((s) => {
      const qty = s.priceUnit === "event" ? 1 : PER_HEAD.includes(s.priceUnit) ? guests || s.minQuantity || 0 : s.minQuantity || 1;
      return qty > 0 ? s.price! * qty : null;
    })
    .filter((x): x is number => x !== null);
  if (options.length) return Math.min(...options);
  return v.priceFrom ?? null;
}

export function capacityFit(v: Vendor, guests: number): "fits" | "tooBig" | "tooSmall" | null {
  const max = v.venue?.capacityMax;
  if (!max || guests <= 0) return null;
  if (guests > max) return "tooSmall";
  if (v.venue?.capacityMin && guests < v.venue.capacityMin) return "tooBig";
  return "fits";
}

/** Sanada boʻshmi: kun qismi tanlangan boʻlsa oʻsha qism, aks holda kamida bitta qism */
export function isFree(busy: Set<Slot> | undefined, slot: Slot | ""): boolean {
  if (slot) return !busy?.has(slot);
  return SLOTS.some((s) => !busy?.has(s));
}

function servesRegion(v: Vendor, regionId: number): boolean {
  if (v.region?.id === regionId) return true;
  return v.deliveryAvailable && v.deliveryZones.some((z) => z.region.id === regionId);
}

/**
 * Har bir vendorga baho. Faqat maʼlumoti bor mezonlar hisoblanadi, natija foizga keltiriladi —
 * shuning uchun sana yoki mehmon soni kiritilmasa ham solishtirish ishlaydi.
 * Ogʻirliklar: sigʻim 30, bandlik 25, narx 20, reyting 15, joylashuv 10.
 */
export function rank(
  vendors: Vendor[],
  ctx: FitContext,
  busyBySlug: Record<string, Set<Slot> | undefined | "loading">,
): Verdict[] {
  const totals = vendors.map((v) => estimateTotal(v, ctx.guests));
  const priced = totals.filter((x): x is number => x !== null && x > 0);
  const cheapest = priced.length ? Math.min(...priced) : null;

  return vendors.map((v, i) => {
    let earned = 0;
    let possible = 0;
    const pros: Reason[] = [];
    const cons: Reason[] = [];
    let blocked = false;

    const cap = capacityFit(v, ctx.guests);
    if (cap) {
      possible += 30;
      if (cap === "fits") { earned += 30; pros.push("fits"); }
      else if (cap === "tooBig") { earned += 15; cons.push("tooBig"); }
      else { blocked = true; cons.push("tooSmall"); }
    }

    const busy = busyBySlug[v.slug];
    if (ctx.date && busy !== "loading") {
      possible += 25;
      if (isFree(busy, ctx.slot)) { earned += 25; pros.push("free"); }
      else { blocked = true; cons.push("busy"); }
    }

    const total = totals[i];
    if (cheapest && priced.length > 1) {
      possible += 20;
      if (total) {
        earned += 20 * (cheapest / total);
        if (total === cheapest) pros.push("cheapest");
        else if (total > cheapest * 1.25) cons.push("pricier");
      }
    }

    possible += 15;
    if (v.ratingCount > 0) {
      // Bahosi koʻp boʻlsa ishonchliroq: 5 ta sharhdan keyin toʻliq
      earned += 15 * (v.ratingAvg / 5) * Math.min(v.ratingCount, 5) / 5;
      if (v.ratingAvg >= 4.5 && v.ratingCount >= 3) pros.push("topRated");
    } else cons.push("noRating");

    if (ctx.regionId) {
      possible += 10;
      if (servesRegion(v, ctx.regionId)) { earned += 10; pros.push("nearby"); }
      else cons.push("otherRegion");
    }

    if (v.isVerified) pros.push("verified");
    return { score: possible ? Math.round((earned / possible) * 100) : 0, blocked, pros, cons, total };
  });
}

/** Eng mosi: bloklanmaganlar ichida eng yuqori baho; bir nechtasi teng boʻlsa — tanlanmaydi */
export function bestIndex(verdicts: Verdict[]): number | null {
  if (verdicts.length < 2) return null;
  const open = verdicts.flatMap((v, i) => (v.blocked ? [] : [i]));
  if (open.length === 0) return null;
  const top = Math.max(...open.map((i) => verdicts[i].score));
  const leaders = open.filter((i) => verdicts[i].score === top);
  return leaders.length === 1 ? leaders[0] : null;
}
