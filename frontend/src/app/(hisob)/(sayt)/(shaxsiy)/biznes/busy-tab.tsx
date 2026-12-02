"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Panel } from "@/components/app/panel";
import { SlotBars } from "@/components/market/slot-bars";
import { Button } from "@/components/ui/button";
import { useSetBusyDates } from "@/lib/api/business";
import type { Schemas } from "@/lib/api/client";
import { formatDateLong, monthName, WEEKDAYS_SHORT } from "@/lib/format";
import { busyMap, SLOTS, type BusyDay, type Slot } from "@/lib/slots";
import { useErrorText } from "@/lib/use-error-text";
import { cn } from "@/lib/utils";
import type { Locale } from "@/i18n/config";

const pad = (n: number) => String(n).padStart(2, "0");

/** Band kunlarni belgilash: har kun tugma; bosilganda shu oy uchun roʻyxat toʻliq almashtiriladi. */
export function BusyTab({ vendor }: { vendor: Schemas["VendorOwnerOut"] }) {
  const t = useTranslations("biz.b");
  const ts = useTranslations("slots");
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
  const [picked, setPicked] = useState<string | null>(null);
  // Server javobi yangilanguncha bosilgan qismlar koʻrinib turadi
  const pendingVars = save.isPending ? save.variables : null;
  const source: BusyDay[] =
    pendingVars && pendingVars.start.startsWith(key) ? (pendingVars.days ?? []) : vendor.busyDays.filter((d) => d.date.startsWith(key));
  const busy = busyMap(source);

  function setSlots(iso: string, slots: Set<Slot>) {
    const next = new Map(busy);
    if (slots.size) next.set(iso, slots);
    else next.delete(iso);
    const list: BusyDay[] = [...next.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, set]) => ({ date, slots: SLOTS.filter((x) => set.has(x)) }));
    save.mutate({ start: `${key}-01`, end: `${key}-${pad(days)}`, dates: [], days: list });
  }
  function toggleSlot(iso: string, slot: Slot) {
    const cur = new Set(busy.get(iso));
    if (cur.has(slot)) cur.delete(slot);
    else cur.add(slot);
    setSlots(iso, cur);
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
              const b = busy.get(iso);
              const full = b?.size === SLOTS.length;
              return (
                <button
                  key={iso}
                  type="button"
                  aria-pressed={picked === iso}
                  aria-label={`${day}: ${full ? t("busy") : b?.size ? SLOTS.filter((x) => b.has(x)).map((x) => ts(x)).join(", ") : t("free")}`}
                  disabled={iso < todayIso}
                  onClick={() => setPicked(picked === iso ? null : iso)}
                  className={cn(
                    "flex aspect-square flex-col items-center justify-center gap-1 rounded-2xl text-sm outline-none focus-visible:ring-4 focus-visible:ring-ring/40 disabled:opacity-40",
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
          {picked && (
            <div className="max-w-md space-y-3 rounded-2xl bg-secondary/60 p-4">
              <p className="font-semibold">{formatDateLong(picked, locale)}</p>
              <div role="group" aria-label={t("slotsLabel")} className="grid gap-2">
                {SLOTS.map((sl) => {
                  const on = !!busy.get(picked)?.has(sl);
                  return (
                    <Button key={sl} type="button" variant={on ? "destructive" : "secondary"} aria-pressed={on} className="justify-between" onClick={() => toggleSlot(picked, sl)}>
                      <span>{ts(`${sl}Long`)}</span>
                      <span>{on ? t("busy") : t("free")}</span>
                    </Button>
                  );
                })}
              </div>
              <div className="flex flex-wrap gap-2">
                <Button type="button" size="sm" variant="outline" onClick={() => setSlots(picked, new Set(SLOTS))}>{t("allDay")}</Button>
                <Button type="button" size="sm" variant="outline" onClick={() => setSlots(picked, new Set())}>{t("clearDay")}</Button>
              </div>
            </div>
          )}
          {save.isPending && <p role="status" className="text-sm text-muted-foreground">{t("saving")}</p>}
          {save.isError && <p role="alert" className="font-semibold text-destructive">{errorText(save.error)}</p>}
        </div>
      </Panel>
    </div>
  );
}
