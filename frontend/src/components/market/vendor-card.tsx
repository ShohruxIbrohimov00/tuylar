"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { BadgeCheck, Check, MapPin, Scale, Users } from "lucide-react";
import { Cover } from "@/components/art/cover";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useCompare } from "@/lib/compare";
import { useCategories } from "@/lib/api/market";
import { highlights } from "@/lib/attributes";
import type { Schemas } from "@/lib/api/client";
import type { Locale } from "@/i18n/config";
import { formatSom, formatSomShort } from "@/lib/format";
import { FavoriteButton } from "./favorite-button";
import { Stars } from "./stars";

export function useVendorTexts() {
  const t = useTranslations("catalog");
  const tu = useTranslations("vendor.unit");
  const locale = useLocale() as Locale;
  const name = (n: { uz: string; ru: string }) => (locale === "ru" ? n.ru : n.uz);
  const price = (v: Pick<Schemas["VendorCard"], "priceFrom" | "priceUnit" | "venue">): string | null => {
    if (v.venue?.pricePerPersonFrom) return t("perPerson", { amount: formatSomShort(v.venue.pricePerPersonFrom, locale) });
    if (v.priceFrom && v.priceUnit) return t("priceFromUnit", { amount: formatSom(v.priceFrom, locale), unit: tu(v.priceUnit) });
    if (v.priceFrom) return t("priceFrom", { amount: formatSom(v.priceFrom, locale) });
    return null;
  };
  const capacity = (v: Pick<Schemas["VendorCard"], "venue">): string | null => {
    const venue = v.venue;
    if (!venue?.capacityMax) return null;
    return venue.capacityMin
      ? t("capacityRange", { min: venue.capacityMin, max: venue.capacityMax })
      : t("capacityUpTo", { max: venue.capacityMax });
  };
  return { name, price, capacity };
}

export function VendorCard({ vendor }: { vendor: Schemas["VendorCard"] }) {
  const t = useTranslations("catalog");
  const { name, price, capacity } = useVendorTexts();
  const where = [vendor.district && name(vendor.district.name), vendor.region && name(vendor.region.name)]
    .filter(Boolean)
    .join(", ");
  const priceText = price(vendor);
  const cap = capacity(vendor);
  const locale = useLocale();
  const category = useCategories().data?.find((c) => c.slug === vendor.category.slug);
  const tags = highlights(category, vendor.attributes as Record<string, unknown>, locale, 3);
  const compare = useCompare();
  const inCompare = compare.slugs.includes(vendor.slug);

  return (
    <article className="group relative overflow-hidden rounded-3xl bg-card shadow-soft">
      <div className="relative aspect-4/3">
        <Cover src={vendor.cover?.thumbUrl ?? vendor.cover?.mediumUrl ?? vendor.cover?.url} className="absolute inset-0" />
        <div className="absolute top-3 right-3 z-10">
          <FavoriteButton vendorId={vendor.id} name={vendor.name} />
        </div>
        {(vendor.isVerified || vendor.isPro) && (
          <div className="absolute top-3 left-3 flex gap-1.5">
            {vendor.isVerified && (
              <Badge className="gap-1 bg-card text-primary-ink">
                <BadgeCheck aria-hidden className="size-3.5" />
                {t("verified")}
              </Badge>
            )}
            {vendor.isPro && <Badge>{t("pro")}</Badge>}
          </div>
        )}
      </div>
      <div className="space-y-2 p-4">
        <p className="text-sm text-muted-foreground">{name(vendor.category.name)}</p>
        <h3 className="text-xl leading-tight font-semibold">
          {/* Butun karta bosiladi (::after), yurakcha esa alohida tugma */}
          <Link href={`/katalog/${vendor.slug}`} className="outline-none after:absolute after:inset-0 focus-visible:underline">
            {vendor.name}
          </Link>
        </h3>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
          {vendor.ratingCount > 0 ? (
            <span className="flex items-center gap-1.5">
              <Stars value={vendor.ratingAvg} label={t("ratingLabel", { avg: vendor.ratingAvg, count: vendor.ratingCount })} />
              <span aria-hidden>
                {vendor.ratingAvg} ({vendor.ratingCount})
              </span>
            </span>
          ) : (
            <Badge variant="secondary">{t("new")}</Badge>
          )}
          {where && (
            <span className="flex items-center gap-1">
              <MapPin aria-hidden className="size-4" />
              {where}
            </span>
          )}
          {cap && (
            <span className="flex items-center gap-1">
              <Users aria-hidden className="size-4" />
              {cap}
            </span>
          )}
        </div>
        {tags.length > 0 && (
          <ul className="flex flex-wrap gap-1.5" aria-label={t("highlights")}>
            {tags.map((x, i) => (
              <li key={`${x}-${i}`} className="rounded-full bg-primary-soft px-2.5 py-0.5 text-sm font-semibold text-primary-ink">{x}</li>
            ))}
          </ul>
        )}
        <div className="flex items-center justify-between gap-2">
          {priceText ? <p className="text-lg font-bold">{priceText}</p> : <span />}
          <Button
            type="button"
            size="sm"
            variant={inCompare ? "default" : "secondary"}
            aria-pressed={inCompare}
            disabled={!inCompare && compare.full}
            onClick={() => compare.toggle(vendor.slug)}
            className="relative z-10"
          >
            {inCompare ? <Check aria-hidden /> : <Scale aria-hidden />}
            {t("compare")}
          </Button>
        </div>
      </div>
    </article>
  );
}
