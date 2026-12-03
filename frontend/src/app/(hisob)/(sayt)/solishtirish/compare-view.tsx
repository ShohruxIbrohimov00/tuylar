"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { Check, Crown, Phone, Scale, X } from "lucide-react";
import { Cover } from "@/components/art/cover";
import { EmptyState } from "@/components/app/empty-state";
import { PageHeader } from "@/components/app/page-header";
import { Panel } from "@/components/app/panel";
import { SlotBars } from "@/components/market/slot-bars";
import { Stars } from "@/components/market/stars";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Locale } from "@/i18n/config";
import { useRegions } from "@/lib/api/hooks";
import { useAvailabilityMany, useVendorsMany } from "@/lib/api/market";
import { useWeddings } from "@/lib/api/weddings";
import { useCompare } from "@/lib/compare";
import { bestIndex, capacityFit, isFree, rank, type FitContext, type Reason, type Vendor, type Verdict } from "@/lib/fit";
import { formatDateLong, formatNumber } from "@/lib/format";
import { readLastWedding } from "@/lib/last-wedding";
import { busyMap, SLOTS, type Slot } from "@/lib/slots";
import { cn } from "@/lib/utils";
import { AddToWedding } from "../katalog/[slug]/add-to-wedding";
import { InquirySheet } from "../katalog/[slug]/inquiry-sheet";

type Row = {
  key: string;
  label: string;
  cell: (v: Vendor, i: number) => React.ReactNode;
  /** Shu qatorda eng yaxshi qiymatli ustunlar */
  best?: number[];
};

const ANY_REGION = "any";


/** Eng katta/kichik qiymatli ustunlar (qiymati boʻlmaganlar hisobga olinmaydi; hammasi teng boʻlsa — hech biri) */
function extreme(values: (number | null | undefined)[], dir: "max" | "min"): number[] {
  const nums = values.filter((x): x is number => typeof x === "number" && x > 0);
  if (nums.length < 2) return [];
  const target = dir === "max" ? Math.max(...nums) : Math.min(...nums);
  if (nums.every((x) => x === target)) return [];
  return values.flatMap((x, i) => (x === target ? [i] : []));
}

export function CompareView() {
  const t = useTranslations("compare");
  const ts = useTranslations("slots");
  const tu = useTranslations("vendor.unit");
  const tc = useTranslations("catalog");
  const locale = useLocale() as Locale;
  const compare = useCompare();
  const weddings = useWeddings();
  const regions = useRegions();
  const list = weddings.data ?? [];
  const lastId = typeof window === "undefined" ? null : readLastWedding();
  const wedding =
    list.find((w) => w.id === lastId) ??
    [...list].sort((a, b) => (a.eventDate ?? "9999").localeCompare(b.eventDate ?? "9999"))[0];

  const [dateInput, setDate] = useState<string | null>(null);
  const [slot, setSlot] = useState<Slot | "">("");
  const [guestInput, setGuests] = useState<string | null>(null);
  const [regionInput, setRegion] = useState<string | null>(null);
  const date = dateInput ?? wedding?.eventDate ?? "";
  const guests = guestInput !== null ? Number(guestInput) || 0 : (wedding?.guestEstimate ?? 0);
  const regionId = regionInput !== null ? (regionInput === ANY_REGION ? null : Number(regionInput)) : (wedding?.regionId ?? null);
  const ctx: FitContext = { guests, date, slot, regionId };
  const name = (n: { uz: string; ru: string }) => (locale === "ru" ? n.ru : n.uz);

  const queries = useVendorsMany(compare.slugs);
  const month = /^\d{4}-\d{2}-\d{2}$/.test(date) ? date.slice(0, 7) : "";
  const avail = useAvailabilityMany(compare.slugs, month);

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

  const loading = queries.some((q) => q.isPending);
  // Oʻchirilgan yoki yashirilgan vendor roʻyxatdan tushadi
  const vendors = queries.flatMap((q) => (q.data ? [q.data] : []));
  const missing = compare.slugs.filter((_, i) => queries[i]?.isError);

  const busyBySlug: Record<string, Set<Slot> | undefined | "loading"> = {};
  compare.slugs.forEach((s, i) => {
    const d = avail[i]?.data;
    busyBySlug[s] = !month ? undefined : d && d.month === month ? busyMap(d.days).get(date) : "loading";
  });
  const verdicts = rank(vendors, ctx, busyBySlug);
  const best = bestIndex(verdicts);
  const anyVenue = vendors.some((v) => v.category.kind === "venue");
  const has = (f: (v: Vendor) => unknown) => vendors.some((v) => !!f(v) && !(Array.isArray(f(v)) && (f(v) as unknown[]).length === 0));

  const rows: Row[] = [
    {
      key: "score",
      label: t("score"),
      cell: (_, i) => <ScoreCell verdict={verdicts[i]} />,
      best: best !== null ? [best] : [],
    },
    {
      key: "total",
      label: `${guests ? t("total", { count: guests }) : t("totalNoGuests")}, ${t("som")}`,
      cell: (_, i) => (verdicts[i].total ? <b className="whitespace-nowrap">{formatNumber(verdicts[i].total!)}</b> : "—"),
      best: extreme(verdicts.map((x) => x.total), "min"),
    },
    {
      key: "price",
      label: `${t("price")}, ${t("som")}`,
      cell: (v) => {
        const price = v.venue?.pricePerPersonFrom ?? v.priceFrom;
        const unit = v.venue?.pricePerPersonFrom ? "person" : v.priceUnit;
        if (!price) return "—";
        return (
          <>
            <span className="block whitespace-nowrap">{v.venue?.pricePerPersonFrom ? formatNumber(price) : tc("priceFrom", { amount: formatNumber(price) })}</span>
            {unit && <span className="block text-xs text-muted-foreground">{tu(unit)}</span>}
          </>
        );
      },
    },
    ...(anyVenue
      ? [
          {
            key: "capacity",
            label: t("capacity"),
            cell: (v: Vendor) => <Capacity v={v} guests={guests} />,
            best: guests ? vendors.flatMap((v, i) => (capacityFit(v, guests) === "fits" ? [i] : [])) : extreme(vendors.map((v) => v.venue?.capacityMax), "max"),
          },
        ]
      : []),
    {
      key: "avail",
      label: date ? t("availOn", { date: formatDateLong(date, locale) }) : t("availability"),
      cell: (v) => <Avail busy={busyBySlug[v.slug]} date={date} slot={slot} />,
    },
    {
      key: "rating",
      label: t("rating"),
      cell: (v) =>
        v.ratingCount > 0 ? (
          <span className="flex flex-wrap items-center gap-x-1.5">
            <Stars value={v.ratingAvg} label={`${v.ratingAvg}`} />
            <span>
              {v.ratingAvg} ({v.ratingCount})
            </span>
          </span>
        ) : (
          <span className="text-muted-foreground">{t("noRating")}</span>
        ),
      best: extreme(vendors.map((v) => (v.ratingCount ? v.ratingAvg : null)), "max"),
    },
    {
      key: "where",
      label: t("where"),
      cell: (v) => [v.district && name(v.district.name), v.region && name(v.region.name)].filter(Boolean).join(", ") || "—",
      best: regionId ? vendors.flatMap((v, i) => (verdicts[i].pros.includes("nearby") ? [i] : [])) : [],
    },
    ...(has((v) => v.venue?.venueType)
      ? [{ key: "type", label: t("type"), cell: (v: Vendor) => (v.venue?.venueType ? name(v.venue.venueType.name) : "—") }]
      : []),
    ...(has((v) => v.halls)
      ? [
          {
            key: "halls",
            label: t("halls"),
            cell: (v: Vendor) =>
              v.halls.length ? (
                <ul className="space-y-1">
                  {v.halls.map((h) => (
                    <li key={h.id}>
                      {h.name}
                      {h.capacityMax ? ` · ${h.capacityMin ? `${h.capacityMin}–` : ""}${h.capacityMax}` : ""}
                    </li>
                  ))}
                </ul>
              ) : (
                "—"
              ),
          },
        ]
      : []),
    ...(has((v) => v.parkingSlots)
      ? [
          {
            key: "parking",
            label: t("parking"),
            cell: (v: Vendor) => (v.parkingSlots ? t("parkingCount", { count: v.parkingSlots }) : "—"),
            best: extreme(vendors.map((v) => v.parkingSlots), "max"),
          },
        ]
      : []),
    ...(has((v) => v.features)
      ? [
          {
            key: "features",
            label: t("features"),
            cell: (v: Vendor) =>
              v.features.length ? (
                <span className="flex flex-wrap gap-1">
                  {v.features.map((f) => (
                    <span key={f.id} className="rounded-full bg-secondary px-2 py-0.5 text-sm">
                      {name(f.name)}
                    </span>
                  ))}
                </span>
              ) : (
                "—"
              ),
            best: extreme(vendors.map((v) => v.features.length), "max"),
          },
        ]
      : []),
    ...(vendors.some((v) => v.category.kind !== "venue")
      ? [
          {
            key: "team",
            label: t("team"),
            cell: (v: Vendor) => (v.category.kind === "venue" ? "—" : v.teamSize > 1 ? t("teamOf", { count: v.teamSize }) : t("solo")),
          },
        ]
      : []),
    ...(vendors.some((v) => v.category.kind === "product")
      ? [
          {
            key: "delivery",
            label: t("delivery"),
            cell: (v: Vendor) =>
              [v.deliveryAvailable && t("deliveryYes"), v.pickupAvailable && t("pickupYes")].filter(Boolean).join(", ") || "—",
          },
        ]
      : []),
    {
      key: "contact",
      label: t("contact"),
      cell: (v) =>
        v.phone ? (
          <a
            className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-full bg-secondary px-2 text-sm font-semibold text-primary-ink sm:w-auto sm:px-4"
            href={`tel:${v.phone}`}
            aria-label={`${t("call")}: ${v.phone}`}
          >
            <Phone aria-hidden className="size-4 shrink-0" />
            <span className="sr-only sm:not-sr-only">{t("call")}</span>
          </a>
        ) : (
          "—"
        ),
    },
  ];

  const cols = { gridTemplateColumns: `repeat(${Math.max(vendors.length, 1)}, minmax(0, 1fr))` };
  const winner = best !== null ? vendors[best] : null;

  return (
    <>
      <PageHeader title={t("title")} hint={t("hint")} action={<Button variant="ghost" onClick={compare.clear}>{t("clear")}</Button>} />

      <Panel className="p-4">
        <p className="mb-3 text-sm text-muted-foreground">{wedding ? t("fromWedding") : t("conditions")}</p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="space-y-1.5">
            <span className="text-sm font-semibold">{t("yourDate")}</span>
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="h-12" />
          </label>
          <label className="space-y-1.5">
            <span className="text-sm font-semibold">{t("yourGuests")}</span>
            <Input
              inputMode="numeric"
              value={guestInput ?? (guests ? String(guests) : "")}
              placeholder="300"
              onChange={(e) => setGuests(e.target.value.replace(/\D/g, "").slice(0, 5))}
              className="h-12"
            />
          </label>
          <div className="space-y-1.5">
            <span id="cmp-region" className="text-sm font-semibold">
              {t("yourRegion")}
            </span>
            <Select value={regionId ? String(regionId) : ANY_REGION} onValueChange={setRegion}>
              <SelectTrigger aria-labelledby="cmp-region" className="h-12! w-full rounded-full bg-card px-4">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ANY_REGION}>{t("anyRegion")}</SelectItem>
                {(regions.data ?? []).map((r) => (
                  <SelectItem key={r.id} value={String(r.id)}>
                    {name(r.name)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <span className="text-sm font-semibold">{t("yourTime")}</span>
            <div role="group" aria-label={t("yourTime")} className="flex flex-wrap gap-1.5">
              {(["", ...SLOTS] as const).map((sl) => (
                <Button
                  key={sl || "any"}
                  type="button"
                  size="sm"
                  variant={slot === sl ? "default" : "secondary"}
                  aria-pressed={slot === sl}
                  onClick={() => setSlot(sl)}
                >
                  {sl ? ts(sl) : ts("any")}
                </Button>
              ))}
            </div>
          </div>
        </div>
      </Panel>

      {missing.length > 0 && (
        <p role="status" className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          {t("missing")}
          <Button variant="ghost" size="sm" onClick={() => missing.forEach(compare.remove)}>
            {t("removeMissing")}
          </Button>
        </p>
      )}

      {winner && best !== null && <Winner vendor={winner} verdict={verdicts[best]} />}
      {!loading && vendors.length >= 2 && best === null && (
        <Panel className="p-5">
          {verdicts.every((x) => x.blocked) ? (
            <>
              <p className="font-semibold">{t("noneFits")}</p>
              <p className="text-sm text-muted-foreground">{t("noneFitsHint")}</p>
            </>
          ) : (
            <>
              <p className="font-semibold">{t("tie")}</p>
              <p className="text-sm text-muted-foreground">{t("tieHint")}</p>
            </>
          )}
        </Panel>
      )}

      <section aria-label={t("table")} className="rounded-3xl bg-card shadow-soft">
        {/* Ustun sarlavhalari: pastga aylantirganda ham koʻrinib turadi */}
        <div
          className="sticky top-15 z-10 grid gap-2 rounded-t-3xl border-b bg-card/95 p-3 backdrop-blur md:top-18"
          style={cols}
        >
          {loading && vendors.length === 0
            ? compare.slugs.map((s) => <span key={s} aria-hidden className="h-24 animate-pulse rounded-2xl bg-secondary" />)
            : vendors.map((v, i) => (
                <div key={v.slug} className="relative min-w-0">
                  <div className="relative aspect-4/3 overflow-hidden rounded-2xl">
                    <Cover src={v.cover?.thumbUrl ?? v.cover?.mediumUrl ?? v.cover?.url} className="absolute inset-0" />
                    {best === i && (
                      <span className="absolute bottom-1.5 left-1.5 flex items-center gap-1 rounded-full bg-success px-2 py-0.5 text-xs font-bold text-white">
                        <Crown aria-hidden className="size-3.5" />
                        {t("bestShort")}
                      </span>
                    )}
                  </div>
                  <Button
                    type="button"
                    size="icon"
                    variant="secondary"
                    aria-label={`${t("remove")}: ${v.name}`}
                    onClick={() => compare.remove(v.slug)}
                    className="absolute top-1 right-1 size-7"
                  >
                    <X aria-hidden />
                  </Button>
                  <Link
                    href={`/katalog/${v.slug}`}
                    className="mt-1.5 line-clamp-2 text-sm leading-tight font-semibold underline-offset-2 hover:underline sm:text-base"
                  >
                    {v.name}
                  </Link>
                  <span className="block truncate text-xs text-muted-foreground">{name(v.category.name)}</span>
                </div>
              ))}
        </div>

        <dl>
          {rows.map((r) => (
            <div key={r.key} className="border-b px-3 py-3 last:border-b-0">
              <dt className="mb-1.5 text-sm font-semibold text-muted-foreground">{r.label}</dt>
              <div className="grid gap-2" style={cols}>
                {vendors.map((v, i) => {
                  // Hammasi teng boʻlsa ajratib koʻrsatishning maʼnosi yoʻq
                  const isBest = !!r.best && r.best.length < vendors.length && r.best.includes(i);
                  return (
                    <dd
                      key={v.slug}
                      className={cn("min-w-0 rounded-xl px-2 py-1.5 text-sm break-words sm:text-base", isBest && "bg-success-soft")}
                    >
                      {r.cell(v, i)}
                      {isBest && r.key !== "score" && (
                        <span className="mt-1 flex items-center gap-1 text-xs font-bold text-success">
                          <Check aria-hidden className="size-3.5" />
                          {t("bestHere")}
                        </span>
                      )}
                    </dd>
                  );
                })}
              </div>
            </div>
          ))}
        </dl>

        <div className="grid gap-2 border-t p-3" style={cols}>
          {vendors.map((v) => (
            <div key={v.slug} className="min-w-0 space-y-2 [&_button]:h-auto [&_button]:min-h-11 [&_button]:px-3 [&_button]:text-sm [&_button]:whitespace-normal [&_a]:h-auto [&_a]:min-h-11 [&_a]:px-3 [&_a]:text-sm [&_a]:whitespace-normal">
              <InquirySheet slug={v.slug} vendorName={v.name} services={v.services} layout={layoutOf(v)} />
            </div>
          ))}
        </div>
      </section>

      {vendors.length < 2 && !loading && <p className="text-muted-foreground">{t("addMore")}</p>}
      <div className="flex justify-center">
        <Button asChild variant="secondary">
          <Link href={vendors[0] ? `/katalog?category=${vendors[0].category.slug}` : "/katalog"}>{t("addFromCatalog")}</Link>
        </Button>
      </div>
    </>
  );
}

function layoutOf(v: Vendor) {
  return v.category.kind === "venue" ? "venue" : v.category.kind === "product" ? "product" : "service";
}

/** Eng mosi: nega aynan shu — sabablar va darhol harakat */
function Winner({ vendor, verdict }: { vendor: Vendor; verdict: Verdict }) {
  const t = useTranslations("compare");
  return (
    <Panel className="overflow-hidden border-2 border-success/40 p-0">
      <div className="flex gap-4 p-4">
        <div className="relative size-24 shrink-0 overflow-hidden rounded-2xl sm:size-28">
          <Cover src={vendor.cover?.thumbUrl ?? vendor.cover?.url} className="absolute inset-0" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 text-sm font-bold text-success">
            <Crown aria-hidden className="size-4" />
            {t("bestTitle")}
          </p>
          <Link href={`/katalog/${vendor.slug}`} className="block text-xl leading-tight font-bold underline-offset-2 hover:underline">
            {vendor.name}
          </Link>
          <p className="mt-0.5 text-sm text-muted-foreground">{t("scoreValue", { score: verdict.score })}</p>
        </div>
      </div>
      <ul className="flex flex-wrap gap-1.5 px-4 pb-3">
        {verdict.pros.map((r) => (
          <ReasonChip key={r} reason={r} good />
        ))}
        {verdict.cons.map((r) => (
          <ReasonChip key={r} reason={r} />
        ))}
      </ul>
      <div className="grid gap-2 border-t bg-secondary/40 p-4 sm:grid-cols-2">
        <InquirySheet slug={vendor.slug} vendorName={vendor.name} services={vendor.services} layout={layoutOf(vendor)} />
        <AddToWedding vendorId={vendor.id} />
      </div>
    </Panel>
  );
}

function ReasonChip({ reason, good }: { reason: Reason; good?: boolean }) {
  const t = useTranslations("compare.reason");
  return (
    <li
      className={cn(
        "flex items-center gap-1 rounded-full px-2.5 py-1 text-sm font-semibold",
        good ? "bg-success-soft text-success" : "bg-secondary text-muted-foreground",
      )}
    >
      {good ? <Check aria-hidden className="size-3.5" /> : <X aria-hidden className="size-3.5" />}
      {t(reason)}
    </li>
  );
}

function ScoreCell({ verdict }: { verdict: Verdict }) {
  const t = useTranslations("compare");
  const tr = useTranslations("compare.reason");
  const main = verdict.cons.find((r) => r === "tooSmall" || r === "busy");
  return (
    <span className="block space-y-1">
      <span className="flex items-baseline gap-1">
        <b className={cn("text-xl", verdict.blocked ? "text-muted-foreground" : "text-foreground")}>{verdict.score}</b>
        <span className="text-xs text-muted-foreground">/ 100</span>
      </span>
      <span className="block h-1.5 overflow-hidden rounded-full bg-secondary">
        <span
          className={cn("block h-full rounded-full", verdict.blocked ? "bg-destructive" : "bg-primary")}
          style={{ width: `${verdict.score}%` }}
        />
      </span>
      {main && <span className="block text-xs font-semibold text-destructive">{tr(main)}</span>}
      {!main && verdict.blocked && <span className="block text-xs text-muted-foreground">{t("notFit")}</span>}
    </span>
  );
}

function Capacity({ v, guests }: { v: Vendor; guests: number }) {
  const t = useTranslations("compare");
  const min = v.venue?.capacityMin;
  const max = v.venue?.capacityMax;
  if (!max) return <>—</>;
  const fit = capacityFit(v, guests);
  return (
    <span className="block space-y-0.5">
      <span className="block">{min ? `${min}–${max}` : `≤ ${max}`}</span>
      {fit && (
        <span className={cn("block text-xs font-semibold", fit === "tooSmall" ? "text-destructive" : fit === "fits" ? "text-success" : "text-muted-foreground")}>
          {t(fit)}
        </span>
      )}
    </span>
  );
}

/** Tanlangan sana (va kun qismi) boʻyicha bandlik */
function Avail({ busy, date, slot }: { busy: Set<Slot> | undefined | "loading"; date: string; slot: Slot | "" }) {
  const t = useTranslations("compare");
  const ts = useTranslations("slots");
  if (!date) return <span className="text-muted-foreground">{t("pickDate")}</span>;
  if (busy === "loading") return <span aria-hidden className="block h-5 w-16 animate-pulse rounded bg-secondary" />;
  const ok = isFree(busy, slot);
  const free = SLOTS.filter((s) => !busy?.has(s));
  return (
    <span className="block space-y-1">
      <span className={cn("block font-semibold", ok ? "text-success" : "text-destructive")}>{ok ? t("free") : t("busy")}</span>
      <SlotBars busy={busy} className="max-w-20" />
      {free.length > 0 && free.length < SLOTS.length && (
        <span className="block text-xs text-muted-foreground">{free.map((s) => ts(s)).join(", ")}</span>
      )}
    </span>
  );
}
