"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Locale } from "@/i18n/config";
import { monthName, WEEKDAYS_SHORT } from "@/lib/format";
import { useAvailability } from "@/lib/api/market";
import { cn } from "@/lib/utils";

const pad = (n: number) => String(n).padStart(2, "0");

/** Bandlik kalendari: band kunlar rang bilan va "band" belgisi bilan (faqat rangga tayanilmaydi). */
export function AvailabilityCalendar({ slug }: { slug: string }) {
  const t = useTranslations("vendor");
  const locale = useLocale() as Locale;
  const today = new Date();
  const [cursor, setCursor] = useState({ year: today.getFullYear(), month: today.getMonth() }); // month: 0..11
  const key = `${cursor.year}-${pad(cursor.month + 1)}`;
  const availability = useAvailability(slug, key);
  const busy = new Set(availability.data?.month === key ? availability.data.busy : []);

  const first = new Date(cursor.year, cursor.month, 1);
  const lead = (first.getDay() + 6) % 7; // dushanba = 0
  const days = new Date(cursor.year, cursor.month + 1, 0).getDate();
  const isCurrent = cursor.year === today.getFullYear() && cursor.month === today.getMonth();
  const shift = (delta: number) =>
    setCursor((c) => {
      const d = new Date(c.year, c.month + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });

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
      <div role="grid" aria-label={t("availability")} className="grid grid-cols-7 gap-1 text-center">
        {WEEKDAYS_SHORT[locale].map((d) => (
          <span key={d} role="columnheader" className="py-1 text-sm text-muted-foreground">
            {d}
          </span>
        ))}
        {Array.from({ length: lead }, (_, i) => (
          <span key={`e${i}`} role="gridcell" aria-hidden />
        ))}
        {Array.from({ length: days }, (_, i) => {
          const day = i + 1;
          const iso = `${key}-${pad(day)}`;
          const isBusy = busy.has(iso);
          return (
            <span
              key={iso}
              role="gridcell"
              aria-label={`${day}: ${isBusy ? t("busy") : t("free")}`}
              className={cn(
                "flex aspect-square flex-col items-center justify-center rounded-2xl text-sm",
                isBusy ? "bg-destructive-soft font-semibold text-destructive line-through" : "bg-secondary/60",
              )}
            >
              {day}
            </span>
          );
        })}
      </div>
      <p className="text-sm text-muted-foreground">{t("availabilityHint")}</p>
    </div>
  );
}
