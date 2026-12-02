"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { Scale, X } from "lucide-react";
import { Cover } from "@/components/art/cover";
import { EmptyState } from "@/components/app/empty-state";
import { PageHeader } from "@/components/app/page-header";
import { Panel } from "@/components/app/panel";
import { SlotBars } from "@/components/market/slot-bars";
import { Stars } from "@/components/market/stars";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Locale } from "@/i18n/config";
import { useAvailability, useVendor } from "@/lib/api/market";
import { useWeddings } from "@/lib/api/weddings";
import { useCompare } from "@/lib/compare";
import { formatDateLong, formatSom } from "@/lib/format";
import { busyMap, SLOTS, type Slot } from "@/lib/slots";
import { cn } from "@/lib/utils";

type Row = { key: string; label: string; cell: (slug: string) => React.ReactNode };

export function CompareView() {
  const t = useTranslations("compare");
  const ts = useTranslations("slots");
  const tc = useTranslations("catalog");
  const locale = useLocale() as Locale;
  const compare = useCompare();
  const weddings = useWeddings();
  const nearest = [...(weddings.data ?? [])].sort((a, b) => (a.eventDate ?? "9999").localeCompare(b.eventDate ?? "9999"))[0];

  const [dateInput, setDate] = useState<string | null>(null);
  const [slot, setSlot] = useState<Slot | "">("");
  const [guestInput, setGuests] = useState<string | null>(null);
  const date = dateInput ?? nearest?.eventDate ?? "";
  const guests = guestInput !== null ? Number(guestInput) || 0 : (nearest?.guestEstimate ?? 0);
  const name = (n: { uz: string; ru: string }) => (locale === "ru" ? n.ru : n.uz);

  if (compare.slugs.length === 0) {
    return (
      <>
        <PageHeader title={t("title")} />
        <Panel>
          <EmptyState icon={Scale} title={t("emptyTitle")} text={t("emptyText")} />
          <div className="flex justify-center pb-6">
            <Button asChild>
              <Link href="/katalog">{t("toCatalog")}</Link>
            </Button>
          </div>
        </Panel>
      </>
    );
  }

  const rows: Row[] = [
    { key: "rating", label: t("rating"), cell: (s) => <Rating slug={s} /> },
    { key: "where", label: t("where"), cell: (s) => <Cell slug={s} render={(v) => [v.district && name(v.district.name), v.region && name(v.region.name), v.address].filter(Boolean).join(", ") || "—"} /> },
    { key: "capacity", label: t("capacity"), cell: (s) => <Cell slug={s} render={(v) => <Capacity min={v.venue?.capacityMin} max={v.venue?.capacityMax} guests={guests} t={t} />} /> },
    { key: "price", label: t("pricePerPerson"), cell: (s) => <Cell slug={s} render={(v) => (v.venue?.pricePerPersonFrom ? formatSom(v.venue.pricePerPersonFrom, locale) : v.priceFrom ? tc("priceFrom", { amount: formatSom(v.priceFrom, locale) }) : "—")} /> },
    { key: "total", label: guests ? t("total", { count: guests }) : t("totalNoGuests"), cell: (s) => <Cell slug={s} render={(v) => (v.venue?.pricePerPersonFrom && guests ? <b>{formatSom(v.venue.pricePerPersonFrom * guests, locale)}</b> : "—")} /> },
    { key: "type", label: t("type"), cell: (s) => <Cell slug={s} render={(v) => (v.venue?.venueType ? name(v.venue.venueType.name) : "—")} /> },
    { key: "halls", label: t("halls"), cell: (s) => <Cell slug={s} render={(v) => (v.halls.length ? <ul className="space-y-1">{v.halls.map((h) => <li key={h.id}>{h.name}{h.capacityMax ? ` · ${h.capacityMin ? `${h.capacityMin}–` : ""}${h.capacityMax}` : ""}</li>)}</ul> : "—")} /> },
    { key: "parking", label: t("parking"), cell: (s) => <Cell slug={s} render={(v) => (v.parkingSlots ? t("parkingCount", { count: v.parkingSlots }) : "—")} /> },
    { key: "features", label: t("features"), cell: (s) => <Cell slug={s} render={(v) => (v.features.length ? <span className="flex flex-wrap gap-1">{v.features.map((f) => <span key={f.id} className="rounded-full bg-secondary px-2.5 py-0.5 text-sm">{name(f.name)}</span>)}</span> : "—")} /> },
    { key: "avail", label: date ? t("availOn", { date: formatDateLong(date, locale) }) : t("availability"), cell: (s) => <Avail slug={s} date={date} slot={slot} /> },
    { key: "contact", label: t("contact"), cell: (s) => <Cell slug={s} render={(v) => (v.phone ? <a className="font-semibold text-primary-ink underline" href={`tel:${v.phone}`}>{v.phone}</a> : "—")} /> },
  ];

  return (
    <>
      <PageHeader title={t("title")} hint={t("hint")} action={<Button variant="ghost" onClick={compare.clear}>{t("clear")}</Button>} />

      <Panel className="p-4">
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="space-y-1.5">
            <span className="text-sm font-semibold">{t("yourDate")}</span>
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="h-12" />
          </label>
          <div className="space-y-1.5">
            <span className="text-sm font-semibold">{t("yourTime")}</span>
            <div role="group" aria-label={t("yourTime")} className="flex flex-wrap gap-2">
              {(["", ...SLOTS] as const).map((sl) => (
                <Button key={sl || "any"} type="button" size="sm" variant={slot === sl ? "default" : "secondary"} aria-pressed={slot === sl} onClick={() => setSlot(sl)}>
                  {sl ? ts(sl) : ts("any")}
                </Button>
              ))}
            </div>
          </div>
          <label className="space-y-1.5">
            <span className="text-sm font-semibold">{t("yourGuests")}</span>
            <Input inputMode="numeric" value={guestInput ?? (guests ? String(guests) : "")} onChange={(e) => setGuests(e.target.value.replace(/\D/g, "").slice(0, 5))} className="h-12" />
          </label>
        </div>
      </Panel>

      <div className="overflow-x-auto rounded-3xl bg-card shadow-soft">
        <table className="w-full min-w-[34rem] table-fixed border-collapse text-left align-top">
          <thead>
            <tr>
              <th scope="col" className="w-28 p-3 sm:w-40" />
              {compare.slugs.map((s) => (
                <th key={s} scope="col" className="p-3 align-top font-normal">
                  <Head slug={s} onRemove={() => compare.remove(s)} removeLabel={t("remove")} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key} className="border-t border-border">
                <th scope="row" className="p-3 text-sm font-semibold text-muted-foreground">{r.label}</th>
                {compare.slugs.map((s) => (
                  <td key={s} className="p-3 align-top">{r.cell(s)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {compare.slugs.length < 2 && <p className="text-muted-foreground">{t("addMore")}</p>}
    </>
  );
}

function Cell({ slug, render }: { slug: string; render: (v: NonNullable<ReturnType<typeof useVendor>["data"]>) => React.ReactNode }) {
  const v = useVendor(slug);
  if (v.isError) return <span className="text-destructive">!</span>;
  if (!v.data) return <span aria-hidden className="block h-5 w-20 animate-pulse rounded bg-secondary" />;
  return <>{render(v.data)}</>;
}

function Head({ slug, onRemove, removeLabel }: { slug: string; onRemove: () => void; removeLabel: string }) {
  const v = useVendor(slug);
  return (
    <div className="relative space-y-2">
      <Button type="button" size="icon" variant="secondary" aria-label={removeLabel} onClick={onRemove} className="absolute top-1 right-1 z-10 size-8">
        <X aria-hidden />
      </Button>
      <div className="relative aspect-4/3 overflow-hidden rounded-2xl">
        <Cover src={v.data?.cover?.thumbUrl ?? v.data?.cover?.mediumUrl ?? v.data?.cover?.url} className="absolute inset-0" />
      </div>
      {v.data ? (
        <Link href={`/katalog/${slug}`} className="block text-lg leading-tight font-semibold underline-offset-2 hover:underline">
          {v.data.name}
        </Link>
      ) : (
        <span aria-hidden className="block h-6 w-24 animate-pulse rounded bg-secondary" />
      )}
    </div>
  );
}

function Rating({ slug }: { slug: string }) {
  const t = useTranslations("compare");
  return (
    <Cell
      slug={slug}
      render={(v) =>
        v.ratingCount > 0 ? (
          <span className="flex items-center gap-1.5">
            <Stars value={v.ratingAvg} label={`${v.ratingAvg}`} />
            {v.ratingAvg} ({v.ratingCount})
          </span>
        ) : (
          t("noRating")
        )
      }
    />
  );
}

function Capacity({ min, max, guests, t }: { min?: number | null; max?: number | null; guests: number; t: ReturnType<typeof useTranslations> }) {
  if (!max) return <>—</>;
  const fits = guests > 0 && guests <= max && (!min || guests >= min);
  const tooSmall = guests > max;
  return (
    <span className="space-y-1">
      <span className="block">{min ? `${min}–${max}` : `≤ ${max}`}</span>
      {guests > 0 && (
        <span className={cn("block text-sm font-semibold", fits ? "text-primary-ink" : "text-destructive")}>
          {fits ? t("fits") : tooSmall ? t("tooSmall") : t("tooBig")}
        </span>
      )}
    </span>
  );
}

/** Tanlangan sana (va kun qismi) boʻyicha bandlik */
function Avail({ slug, date, slot }: { slug: string; date: string; slot: Slot | "" }) {
  const t = useTranslations("compare");
  const ts = useTranslations("slots");
  const month = /^\d{4}-\d{2}-\d{2}$/.test(date) ? date.slice(0, 7) : "";
  const q = useAvailability(slug, month || "2000-01");
  if (!month) return <span className="text-muted-foreground">{t("pickDate")}</span>;
  if (q.data?.month !== month) return <span aria-hidden className="block h-5 w-20 animate-pulse rounded bg-secondary" />;
  const b = busyMap(q.data.days).get(date);
  const free = SLOTS.filter((s) => !b?.has(s));
  const ok = slot ? !b?.has(slot) : free.length > 0;
  return (
    <span className="space-y-1.5">
      <span className={cn("block font-semibold", ok ? "text-primary-ink" : "text-destructive")}>{ok ? t("free") : t("busy")}</span>
      <SlotBars busy={b} className="max-w-24" />
      <span className="block text-sm text-muted-foreground">
        {free.length === SLOTS.length ? t("allFree") : free.length ? `${t("freeParts")}: ${free.map((s) => ts(s)).join(", ")}` : t("noFree")}
      </span>
    </span>
  );
}
