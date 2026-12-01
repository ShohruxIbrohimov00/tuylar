/** Toʻy formasi: tekshiruv qoidalari backend sxemasi (WeddingCreate) bilan bir xil. */
import { z } from "zod";
import type { Schemas } from "@/lib/api/client";
import { formatTime } from "@/lib/format";

// Xato matni oʻrniga kalit: `form.<kalit>` tarjimasi koʻrsatiladi
const name = z.string().trim().min(1, "required").max(100, "tooLong");

export const weddingSchema = z.object({
  brideName: name,
  groomName: name,
  eventDate: z.string().refine((v) => v === "" || /^(19|20|21)\d{2}-\d{2}-\d{2}$/.test(v), "dateInvalid"),
  eventTime: z.string(),
  regionId: z.string(),
  venueName: z.string().trim().max(200, "tooLong"),
  venueAddress: z.string().trim().max(300, "tooLong"),
  guestEstimate: z.string().refine((v) => v === "" || (/^\d+$/.test(v) && Number(v) <= 10_000), "guestRange"),
  budgetTotal: z.number().int().min(0).max(10 ** 13).nullable(),
});

export type WeddingValues = z.infer<typeof weddingSchema>;

export const EMPTY_WEDDING: WeddingValues = {
  brideName: "",
  groomName: "",
  eventDate: "",
  eventTime: "",
  regionId: "",
  venueName: "",
  venueAddress: "",
  guestEstimate: "",
  budgetTotal: null,
};

export function toValues(w: Schemas["WeddingOut"]): WeddingValues {
  return {
    brideName: w.brideName,
    groomName: w.groomName,
    eventDate: w.eventDate ?? "",
    eventTime: w.eventTime ? formatTime(w.eventTime) : "",
    regionId: w.regionId ? String(w.regionId) : "",
    venueName: w.venueName ?? "",
    venueAddress: w.venueAddress ?? "",
    guestEstimate: w.guestEstimate === null ? "" : String(w.guestEstimate),
    budgetTotal: w.budgetTotal,
  };
}

/**
 * Soʻrov tanasi. Boʻsh maydon `null` boʻladi (tozalash). `title` va xarita koordinatalari yuborilmaydi,
 * shuning uchun PATCH ularni oʻzgartirmaydi.
 */
export function toBody(v: WeddingValues) {
  return {
    brideName: v.brideName,
    groomName: v.groomName,
    eventDate: v.eventDate || null,
    eventTime: v.eventTime || null,
    regionId: v.regionId ? Number(v.regionId) : null,
    venueName: v.venueName || null,
    venueAddress: v.venueAddress || null,
    guestEstimate: v.guestEstimate === "" ? null : Number(v.guestEstimate),
    budgetTotal: v.budgetTotal,
  } satisfies Schemas["WeddingCreate"];
}
