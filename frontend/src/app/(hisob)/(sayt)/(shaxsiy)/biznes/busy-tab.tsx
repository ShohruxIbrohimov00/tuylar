"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Panel } from "@/components/app/panel";
import { Button } from "@/components/ui/button";
import { useSetBusyDates } from "@/lib/api/business";
import type { Schemas } from "@/lib/api/client";
import { monthName, WEEKDAYS_SHORT } from "@/lib/format";
import { useErrorText } from "@/lib/use-error-text";
import { cn } from "@/lib/utils";
import type { Locale } from "@/i18n/config";

const pad = (n: number) => String(n).padStart(2, "0");

/** Band kunlarni belgilash: har kun tugma; bosilganda shu oy uchun roʻyxat toʻliq almashtiriladi. */
export function BusyTab({ vendor }: { vendor: Schemas["VendorOwnerOut"] }) {
  const t = useTranslations("biz.b");
  const tv = useTranslations("vendor");
  const locale = useLocale() as Locale;
  const errorText = useErrorText();
  const save = useSetBusyDates();
  const today = new Date();
  const [cursor, setCursor] = useState({ year: today.getFullYear(), month: today.getMonth() });
  const key = `${cursor.year}-${pad(cursor.month + 1)}`;
  const days = new Date(cursor.year, cursor.month + 1, 0).getDate();
  const lead = (new Date(cursor.year, cursor.month, 1).getDay() + 6) % 7;
  const todayIso = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;
  const isCurrent = cursor.year === today.getFullYear() && cursor.month === today.getMonth();
  // Server javobi yangilanguncha bosilgan kunlar koʻrinib turadi
  const pendingVars = save.isPending ? save.variables : null;
  const busy = new Set(pendingVars && pendingVars.start.startsWith(key) ? pendingVars.dates : vendor.busyDates.filter((d) => d.startsWith(key)));

  function toggle(iso: string) {
    const next = new Set(busy);
    if (next.has(iso)) next.delete(iso);
    else next.add(iso);
    save.mutate({ start: `${key}-01`, end: `${key}-${pad(days)}`, dates: [...next].sort() });
  }
  const shift = (delta: number) =>
    setCursor((c) => {
      const d = new Date(c.year, c.month + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });

  return (
    <div className="mt-3">
      <Panel title={t("title")}>
        <div className="space-y-3 px-5 pb-5">
          <p className="text-muted-foreground">{t("hint")}</p>
          <div className="flex items-center justify-between">
            <Button type="button" variant="secondary" size="icon" aria-label={tv("prevMonth")} disabled={isCurrent} onClick={() => shift(-1)}><ChevronLeft aria-hidden /></Button>
            <p aria-live="polite" className="text-lg font-semibold">{monthName(cursor.month, locale)} {cursor.year}</p>
            <Button type="button" variant="secondary" size="icon" aria-label={tv("nextMonth")} onClick={() => shift(1)}><ChevronRight aria-hidden /></Button>
          </div>
          <div className="grid max-w-md grid-cols-7 gap-1 text-center">
            {WEEKDAYS_SHORT[locale].map((d) => (<span key={d} className="py-1 text-sm text-muted-foreground">{d}</span>))}
            {Array.from({ length: lead }, (_, i) => (<span key={`e${i}`} aria-hidden />))}
            {Array.from({ length: days }, (_, i) => {
              const day = i + 1;
              const iso = `${key}-${pad(day)}`;
              const on = busy.has(iso);
              return (
                <button
                  key={iso}
                  type="button"
                  aria-pressed={on}
                  aria-label={`${day}: ${on ? t("busy") : t("free")}`}
                  disabled={iso < todayIso}
                  onClick={() => toggle(iso)}
                  className={cn(
                    "aspect-square rounded-2xl text-sm outline-none focus-visible:ring-4 focus-visible:ring-ring/40 disabled:opacity-40",
                    on ? "bg-destructive-soft font-semibold text-destructive line-through" : "bg-secondary/60 hover:bg-secondary",
                  )}
                >
                  {day}
                </button>
              );
            })}
          </div>
          {save.isPending && <p role="status" className="text-sm text-muted-foreground">{t("saving")}</p>}
          {save.isError && <p role="alert" className="font-semibold text-destructive">{errorText(save.error)}</p>}
        </div>
      </Panel>
    </div>
  );
}
