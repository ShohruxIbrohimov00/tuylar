"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { SlotBars } from "@/components/market/slot-bars";
import { Button } from "@/components/ui/button";
import type { Locale } from "@/i18n/config";
import { formatDateLong, monthName, WEEKDAYS_SHORT } from "@/lib/format";
import { useAvailability } from "@/lib/api/market";
import { busyMap, SLOTS } from "@/lib/slots";
import { cn } from "@/lib/utils";

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Bandlik kalendari. Har kunda 3 ta chiziq: nahorgi osh / abet / kechki.
 * Butun kun band — qizil va chizilgan; qisman band — kunning band qismi qizil chiziq bilan.
 * Kunni bossangiz, qaysi qismi boʻshligi yozib chiqiladi.
 */
export function AvailabilityCalendar({ slug }: { slug: string }) {
  const t = useTranslations("vendor");
  const ts = useTranslations("slots");
  const locale = useLocale() as Locale;
  const today = new Date();
  const [cursor, setCursor] = useState({ year: today.getFullYear(), month: today.getMonth() }); // month: 0..11
  const [picked, setPicked] = useState<string | null>(null);
  const key = `${cursor.year}-${pad(cursor.month + 1)}`;
  const availability = useAvailability(slug, key);
  const data = availability.data?.month === key ? availability.data : undefined;
  const busy = busyMap(data?.days);

  const first = new Date(cursor.year, cursor.month, 1);
  const lead = (first.getDay() + 6) % 7; // dushanba = 0
  const days = new Date(cursor.year, cursor.month + 1, 0).getDate();
  const isCurrent = cursor.year === today.getFullYear() && cursor.month === today.getMonth();
  const shift = (delta: number) =>
    setCursor((c) => {
      const d = new Date(c.year, c.month + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });
  const pickedBusy = picked ? busy.get(picked) : undefined;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <Button type="button" variant="secondary" size="icon" aria-label={t("prevMonth")} disabled={isCurrent} onClick={() => shift(-1)}>
          <ChevronLeft aria-hidden />
        </Button>
        <p aria-live="polite" className="text-lg font-semibold">
          {monthName(cursor.month, locale)} {cursor.year}
        </p>
        <Button type="button" variant="secondary" size="icon" aria-label={t("nextMonth")} onClick={() => shift(1)}>
          <ChevronRight aria-hidden />
        </Button>
      </div>
      <div role="group" aria-label={t("availability")} className="grid grid-cols-7 gap-1 text-center">
        {WEEKDAYS_SHORT[locale].map((d) => (
          <span key={d} className="py-1 text-sm text-muted-foreground">
            {d}
          </span>
        ))}
        {Array.from({ length: lead }, (_, i) => (
          <span key={`e${i}`} aria-hidden />
        ))}
        {Array.from({ length: days }, (_, i) => {
          const day = i + 1;
          const iso = `${key}-${pad(day)}`;
          const b = busy.get(iso);
          const full = b?.size === SLOTS.length;
          const state = full ? t("busy") : b?.size ? SLOTS.filter((s) => !b.has(s)).map((s) => ts(s)).join(", ") : t("free");
          return (
            <button
              key={iso}
              type="button"
             
              aria-pressed={picked === iso}
              aria-label={`${day}: ${full ? t("busy") : b?.size ? `${t("free")}: ${state}` : t("free")}`}
              onClick={() => setPicked(picked === iso ? null : iso)}
              className={cn(
                "flex aspect-square flex-col items-center justify-center gap-1 rounded-2xl text-sm outline-none focus-visible:ring-4 focus-visible:ring-ring/40",
                full ? "bg-destructive-soft font-semibold text-destructive line-through" : "bg-secondary/60 hover:bg-secondary",
                picked === iso && "ring-2 ring-primary",
              )}
            >
              {day}
              <SlotBars busy={b} />
            </button>
          );
        })}
      </div>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
        <li className="flex items-center gap-1.5">
          <span aria-hidden className="h-1.5 w-4 rounded-full bg-primary/35" />
          {t("free")}
        </li>
        <li className="flex items-center gap-1.5">
          <span aria-hidden className="h-1.5 w-4 rounded-full bg-destructive" />
          {t("busy")}
        </li>
        <li>{ts("order")}</li>
      </ul>
      {picked ? (
        <div role="status" className="rounded-2xl bg-secondary/60 p-4">
          <p className="font-semibold">{formatDateLong(picked, locale)}</p>
          <ul className="mt-2 space-y-1">
            {SLOTS.map((s) => (
              <li key={s} className="flex items-center justify-between gap-3">
                <span>{ts(`${s}Long`)}</span>
                <span className={cn("font-semibold", pickedBusy?.has(s) ? "text-destructive" : "text-primary-ink")}>
                  {pickedBusy?.has(s) ? t("busy") : t("free")}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">{t("availabilityHint")}</p>
      )}
    </div>
  );
}
