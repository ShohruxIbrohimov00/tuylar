"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Scale, Search, Sparkles, Store, X } from "lucide-react";
import { EmptyState } from "@/components/app/empty-state";
import { PageHeader } from "@/components/app/page-header";
import { Panel } from "@/components/app/panel";
import { ErrorScreen } from "@/components/app/status-screen";
import { VendorCard } from "@/components/market/vendor-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CATALOG_PAGE_SIZE, useCategories, useVendors, type VendorFilters } from "@/lib/api/market";
import { useCompare } from "@/lib/compare";
import type { Schemas } from "@/lib/api/client";
import { useWeddings } from "@/lib/api/weddings";
import type { Locale } from "@/i18n/config";
import { formatDateLong } from "@/lib/format";
import { useErrorText } from "@/lib/use-error-text";
import { FiltersSheet } from "./filters-sheet";

const SORTS = ["rating", "price_asc", "price_desc", "new", "popular"] as const;

function useDebounced<T>(value: T, ms: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(id);
  }, [value, ms]);
  return debounced;
}

export function CatalogView() {
  const t = useTranslations("catalog");
  const locale = useLocale();
  const router = useRouter();
  const params = useSearchParams();
  const errorText = useErrorText();
  const categories = useCategories();
  const weddings = useWeddings();
  const compare = useCompare();
  // "Toʻyim boʻyicha": havoladagi toʻy (ishlar sahifasidan) yoki eng yaqin toʻy
  const weddingParam = params.get("wedding");
  const myWedding =
    (weddings.data ?? []).find((w) => w.id === weddingParam) ??
    [...(weddings.data ?? [])].sort((a, b) => (a.eventDate ?? "9999").localeCompare(b.eventDate ?? "9999"))[0] ??
    null;
  const [fitApplied, setFitApplied] = useState(false);

  const [filters, setFilters] = useState<VendorFilters>({
    category: params.get("category"),
    q: "",
    regionId: null,
    priceMax: null,
    capacity: null,
    venueTypeId: null,
    featureIds: [],
    homeVisit: false,
    date: "",
    slot: "",
    attrs: [],
    minRating: null,
    sort: "rating",
    page: 1,
  });
  const [query, setQuery] = useState("");
  const q = useDebounced(query.trim(), 300);
  const effective: VendorFilters = { ...filters, q };
  const vendors = useVendors(effective);

  const patch = (p: Partial<VendorFilters>) => setFilters((f) => ({ ...f, ...p, page: 1 }));
  const selected = categories.data?.find((c) => c.slug === filters.category);
  const isVenue = selected?.kind === "venue";
  const name = (n: { uz: string; ru: string }) => (locale === "ru" ? n.ru : n.uz);

  function pickCategory(slug: string | null) {
    // Toʻyxona boʻlmagan kategoriyada sigʻim va joy turi ma'nosiz
    patch({ category: slug, capacity: null, venueTypeId: null, featureIds: [], attrs: [] });
    router.replace(slug ? `/katalog?category=${slug}` : "/katalog", { scroll: false });
  }

  const pages = vendors.data ? Math.max(1, Math.ceil(vendors.data.total / CATALOG_PAGE_SIZE)) : 1;

  return (
    <>
      <PageHeader title={t("title")} hint={t("hint")} />

      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <div className="relative md:w-96">
          <Search aria-hidden className="absolute top-3.5 left-4 size-5 text-muted-foreground" />
          <Input
            aria-label={t("searchLabel")}
            placeholder={t("searchPlaceholder")}
            value={query}
            maxLength={100}
            onChange={(e) => {
              setQuery(e.target.value);
              setFilters((f) => ({ ...f, page: 1 }));
            }}
            className="border-0 pl-12 shadow-soft"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <FiltersSheet filters={filters} isVenue={isVenue} category={selected} onApply={(d) => patch(d)} />
          <Select value={filters.sort} onValueChange={(v) => patch({ sort: v as VendorFilters["sort"] })}>
            <SelectTrigger aria-label={t("sortLabel")} className="h-12! w-52 rounded-full bg-card px-4 text-base">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SORTS.map((s) => (
                <SelectItem key={s} value={s}>
                  {t(`sort.${s}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div role="group" aria-label={t("categories")} className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        <Button size="sm" variant={filters.category === null ? "default" : "secondary"} aria-pressed={filters.category === null} onClick={() => pickCategory(null)} className="shrink-0">
          {t("all")}
        </Button>
        {(categories.data ?? []).map((c) => (
          <Button
            key={c.id}
            size="sm"
            variant={filters.category === c.slug ? "default" : "secondary"}
            aria-pressed={filters.category === c.slug}
            onClick={() => pickCategory(c.slug)}
            className="shrink-0"
          >
            {name(c.name)}
          </Button>
        ))}
      </div>

      {myWedding && (
        <WeddingFit
          wedding={myWedding}
          isVenue={isVenue}
          active={fitApplied}
          auto={!!weddingParam}
          onApply={(p) => {
            setFitApplied(true);
            patch(p);
          }}
          onReset={() => {
            setFitApplied(false);
            patch({ regionId: null, date: "", capacity: null });
          }}
        />
      )}

      {vendors.isError && !vendors.data ? (
        <ErrorScreen message={errorText(vendors.error)} onRetry={() => vendors.refetch()} />
      ) : !vendors.data ? (
        <ul aria-hidden className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <li key={i} className="h-72 animate-pulse rounded-3xl bg-card" />
          ))}
        </ul>
      ) : vendors.data.items.length === 0 ? (
        <Panel>
          <EmptyState icon={Store} title={t("emptyTitle")} text={t("emptyText")} />
        </Panel>
      ) : (
        <>
          <p role="status" className="text-muted-foreground">
            {t("results", { count: vendors.data.total })}
          </p>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {vendors.data.items.map((v) => (
              <li key={v.id}>
                <VendorCard vendor={v} />
              </li>
            ))}
          </ul>
          {pages > 1 && (
            <nav aria-label={t("pageOf", { page: filters.page, pages })} className="flex items-center justify-between gap-3">
              <Button variant="secondary" disabled={filters.page <= 1} onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}>
                {t("prev")}
              </Button>
              <span className="text-sm text-muted-foreground">{t("pageOf", { page: filters.page, pages })}</span>
              <Button variant="secondary" disabled={filters.page >= pages} onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}>
                {t("next")}
              </Button>
            </nav>
          )}
        </>
      )}

      <Panel>
        <div className="flex flex-col items-start gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xl font-semibold">{t("becomeVendor")}</p>
            <p className="text-muted-foreground">{t("becomeVendorText")}</p>
          </div>
          <Button asChild size="lg">
            <Link href="/biznes">{t("becomeVendorGo")}</Link>
          </Button>
        </div>
      </Panel>
      {compare.slugs.length > 0 && (
        <div className="fixed inset-x-4 bottom-24 z-30 mx-auto flex max-w-xl items-center justify-between gap-3 rounded-full bg-card px-5 py-3 shadow-soft ring-1 ring-border md:bottom-6">
          <span className="flex items-center gap-2 font-semibold">
            <Scale aria-hidden className="size-5 text-primary-ink" />
            {t("compareCount", { count: compare.slugs.length })}
          </span>
          <span className="flex items-center gap-2">
            <Button size="icon" variant="ghost" aria-label={t("compareClear")} onClick={compare.clear}>
              <X aria-hidden />
            </Button>
            <Button asChild size="sm" disabled={compare.slugs.length < 2}>
              <Link href="/solishtirish" aria-disabled={compare.slugs.length < 2}>
                {t("compareOpen")}
              </Link>
            </Button>
          </span>
        </div>
      )}
    </>
  );
}

/** Toʻy shartlarini (sana, viloyat, mehmon soni) filtrga bir bosishda qoʻyadi; ishlar sahifasidan kelinsa — darhol */
function WeddingFit({
  wedding,
  isVenue,
  active,
  auto,
  onApply,
  onReset,
}: {
  wedding: Schemas["WeddingOut"];
  isVenue: boolean;
  active: boolean;
  auto: boolean;
  onApply: (p: Partial<VendorFilters>) => void;
  onReset: () => void;
}) {
  const t = useTranslations("catalog.fit");
  const locale = useLocale();
  const filters: Partial<VendorFilters> = {
    regionId: wedding.regionId ?? null,
    date: wedding.eventDate ?? "",
    capacity: isVenue ? (wedding.guestEstimate ?? null) : null,
  };
  const parts = [
    wedding.eventDate && formatDateLong(wedding.eventDate, locale as Locale),
    isVenue && wedding.guestEstimate && t("guests", { count: wedding.guestEstimate }),
  ].filter(Boolean);
  const usable = !!(wedding.regionId || wedding.eventDate || (isVenue && wedding.guestEstimate));
  const applied = useRef(false);

  useEffect(() => {
    if (auto && usable && !applied.current) {
      applied.current = true;
      onApply(filters);
    }
  });

  if (!usable) return null;
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-3xl bg-primary-soft p-3">
      <Sparkles aria-hidden className="size-5 shrink-0 text-primary-ink" />
      <p className="min-w-0 flex-1 text-sm">
        <b>{t(active ? "on" : "title")}</b>
        {parts.length > 0 && <span className="text-muted-foreground"> · {parts.join(" · ")}</span>}
      </p>
      {active ? (
        <Button size="sm" variant="ghost" onClick={onReset}>
          {t("reset")}
        </Button>
      ) : (
        <Button size="sm" onClick={() => onApply(filters)}>
          {t("apply")}
        </Button>
      )}
    </div>
  );
}
