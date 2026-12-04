"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import {
  BadgeCheck,
  CalendarClock,
  Car,
  ChevronLeft,
  Clock,
  Layers,
  MapPin,
  Phone,
  Send,
  Truck,
  Users,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import { Cover } from "@/components/art/cover";
import { Panel } from "@/components/app/panel";
import { ErrorScreen, LoadingScreen } from "@/components/app/status-screen";
import { Map } from "@/components/map/map";
import { AttributeLinks, AttributeView } from "@/components/market/attribute-view";
import { FavoriteButton } from "@/components/market/favorite-button";
import { Stars } from "@/components/market/stars";
import { useVendorTexts } from "@/components/market/vendor-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Schemas } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import { useCategories, useVendor } from "@/lib/api/market";
import { defsFor, formatAttr, type AttrDef, type CategoryFull, type ProfileLayout } from "@/lib/attributes";
import { formatSom } from "@/lib/format";
import { useErrorText } from "@/lib/use-error-text";
import { cn } from "@/lib/utils";
import type { Locale } from "@/i18n/config";
import { AddToWedding } from "./add-to-wedding";
import { AvailabilityCalendar } from "./availability-calendar";
import { InquirySheet } from "./inquiry-sheet";
import { ReviewsSection } from "./reviews-section";

type Vendor = Schemas["VendorDetail"];
type Service = Schemas["ServiceOut"];

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="space-y-3">
      <h2 id={id} className="text-2xl font-semibold">
        {title}
      </h2>
      {children}
    </section>
  );
}

/** Bo'lim turiga qarab sahifa bo'limlari tartibi: to'yxonada zallar va xarita, ijrochida janr va video, avtoparkda mashinalar... */
const ORDER: Record<ProfileLayout, string[]> = {
  venue: ["about", "attrs", "features", "halls", "services", "location", "availability", "reviews"],
  performer: ["about", "attrs", "links", "services", "availability", "reviews", "location"],
  visual: ["about", "portfolio", "attrs", "links", "services", "availability", "reviews", "location"],
  product: ["about", "services", "attrs", "delivery", "reviews", "location"],
  fleet: ["about", "services", "attrs", "availability", "reviews", "location"],
  service: ["about", "attrs", "links", "features", "services", "availability", "reviews", "location"],
};

export function VendorPage({ slug }: { slug: string }) {
  const t = useTranslations("vendor");
  const tc = useTranslations("catalog");
  const locale = useLocale() as Locale;
  const errorText = useErrorText();
  const vendor = useVendor(slug);
  const categories = useCategories();
  const { name, price, capacity } = useVendorTexts();
  const [photo, setPhoto] = useState(0);

  if (vendor.error instanceof ApiError && vendor.error.status === 404) {
    return (
      <ErrorScreen message={t("notFound")}>
        <Button asChild size="lg" className="w-full">
          <Link href="/katalog">{t("toCatalog")}</Link>
        </Button>
      </ErrorScreen>
    );
  }
  if (vendor.isError) return <ErrorScreen message={errorText(vendor.error)} onRetry={() => vendor.refetch()} />;
  if (!vendor.data) return <LoadingScreen />;

  const v = vendor.data;
  const category = categories.data?.find((c) => c.slug === v.category.slug);
  const layout: ProfileLayout = category?.profileLayout ?? (v.category.kind === "venue" ? "venue" : v.category.kind === "product" ? "product" : "service");
  const vendorDefs = defsFor(category, "vendor");
  const attrs = (v.attributes ?? {}) as Record<string, unknown>;
  const serviceDefs = defsFor(category, "service");
  const linkDefs = vendorDefs.filter((d) => d.type === "links" && Array.isArray(attrs[d.key]) && (attrs[d.key] as unknown[]).length);
  const photos = v.portfolio.map((p) => p.media);
  const shown = photos[photo] ?? null;
  const where = [v.address, v.district && name(v.district.name), v.region && name(v.region.name)].filter(Boolean).join(", ");
  const priceText = price(v);
  const mapUrl = v.lat != null && v.lng != null ? `https://www.google.com/maps?q=${v.lat},${v.lng}` : null;
  const desc = v.description ? (locale === "ru" ? v.description.ru : v.description.uz) : null;
  const facts = keyFacts(v, layout, category, locale, t, capacity(v));

  const sections: Record<string, React.ReactNode> = {
    about: desc && (
      <Section id="about" title={t("about")}>
        <p className="whitespace-pre-line">{desc}</p>
      </Section>
    ),
    attrs: vendorDefs.some((d) => d.type !== "links" && attrs[d.key] !== undefined) && (
      <Section id="attrs" title={t(`sections.attrs.${layout}`)}>
        <Panel className="p-5">
          <AttributeView defs={vendorDefs} values={attrs} links={false} />
        </Panel>
      </Section>
    ),
    links: linkDefs.length > 0 && (
      <Section id="links" title={t(`sections.links.${layout === "visual" ? "visual" : "other"}`)}>
        <div className="space-y-2">
          {linkDefs.map((d) => (
            <AttributeLinks key={d.key} urls={attrs[d.key] as string[]} />
          ))}
        </div>
      </Section>
    ),
    portfolio: photos.length > 1 && (
      <Section id="portfolio" title={t("portfolio")}>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {photos.map((m, i) => (
            <li key={m.id} className={cn(i === 0 && "col-span-2 row-span-2")}>
              <button type="button" aria-label={t("photoOf", { n: i + 1 })} onClick={() => { setPhoto(i); window.scrollTo({ top: 0, behavior: "smooth" }); }} className="block aspect-square w-full overflow-hidden rounded-2xl outline-none focus-visible:ring-4 focus-visible:ring-ring/40">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={(i === 0 ? m.mediumUrl : m.thumbUrl) ?? m.url} alt="" className="size-full object-cover transition-transform hover:scale-105" />
              </button>
            </li>
          ))}
        </ul>
      </Section>
    ),
    features: v.features.length > 0 && (
      <Section id="features" title={t("features")}>
        <ul className="flex flex-wrap gap-2">
          {v.features.map((f) => (
            <li key={f.id} className="rounded-full bg-primary-soft px-4 py-2 text-sm font-semibold text-primary-ink">
              {name(f.name)}
            </li>
          ))}
        </ul>
      </Section>
    ),
    halls: v.halls.length > 0 && (
      <Section id="halls" title={t("halls")}>
        <ul className="grid gap-3 sm:grid-cols-2">
          {v.halls.map((h) => (
            <li key={h.id} className="rounded-3xl bg-card p-4 shadow-soft">
              <p className="text-lg font-semibold">{h.name}</p>
              {h.capacityMax && (
                <p className="flex items-center gap-1.5 text-muted-foreground">
                  <Users aria-hidden className="size-4" />
                  {h.capacityMin ? t("hallCapacity", { min: h.capacityMin, max: h.capacityMax }) : tc("capacityUpTo", { max: h.capacityMax })}
                </p>
              )}
              {h.pricePerPerson ? <p className="font-bold">{t("hallPrice", { amount: formatSom(h.pricePerPerson, locale) })}</p> : null}
            </li>
          ))}
        </ul>
      </Section>
    ),
    services: v.services.length > 0 && (
      <Section id="services" title={t(`sections.services.${layout}`)}>
        <ServiceList services={v.services} defs={serviceDefs} layout={layout} />
      </Section>
    ),
    delivery: (v.pickupAvailable || v.deliveryAvailable) && (
      <Section id="delivery" title={t("deliveryTitle")}>
        <Panel className="space-y-3 p-4">
          <ul className="space-y-1.5">
            {v.pickupAvailable && <li className="flex items-center gap-2"><MapPin aria-hidden className="size-4 text-primary-ink" />{t("pickup")}{v.address ? `: ${v.address}` : ""}</li>}
            {v.deliveryAvailable && <li className="flex items-center gap-2"><Truck aria-hidden className="size-4 text-primary-ink" />{t("delivery")}</li>}
            {v.leadTimeDays != null && <li>{t("leadTime", { count: v.leadTimeDays })}</li>}
          </ul>
          {v.deliveryAvailable && v.deliveryZones.length > 0 && (
            <ul className="divide-y rounded-2xl bg-secondary/60">
              {v.deliveryZones.map((z, i) => (
                <li key={i} className="flex items-center justify-between gap-3 px-4 py-2.5">
                  <span>{z.district ? name(z.district.name) : t("zoneAll", { region: name(z.region.name) })}</span>
                  <span className="font-semibold">{z.price != null ? (z.price === 0 ? tc("free") : formatSom(z.price, locale)) : t("zoneAgree")}</span>
                </li>
              ))}
            </ul>
          )}
          {v.deliveryNote && <p className="text-muted-foreground">{v.deliveryNote}</p>}
        </Panel>
      </Section>
    ),
    location: mapUrl && (
      <Section id="location" title={t("location")}>
        <Panel className="space-y-3 p-4">
          {v.address && <p className="font-medium">{where}</p>}
          <div className="overflow-hidden rounded-2xl">
            <Map lat={v.lat ?? null} lng={v.lng ?? null} />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild size="sm">
              <a href={`https://yandex.com/maps/?pt=${v.lng},${v.lat}&z=16&l=map`} target="_blank" rel="noopener noreferrer">
                <MapPin aria-hidden />
                {t("routeYandex")}
              </a>
            </Button>
            <Button asChild variant="outline" size="sm">
              <a href={`https://www.google.com/maps/dir/?api=1&destination=${v.lat},${v.lng}`} target="_blank" rel="noopener noreferrer">
                {t("routeGoogle")}
              </a>
            </Button>
          </div>
        </Panel>
      </Section>
    ),
    availability: (
      <Section id="availability" title={t("availability")}>
        <Panel className="p-4">
          <AvailabilityCalendar slug={v.slug} />
        </Panel>
      </Section>
    ),
    reviews: <ReviewsSection slug={v.slug} ratingAvg={v.ratingAvg} ratingCount={v.ratingCount} />,
  };

  return (
    <>
      <Button asChild variant="ghost" size="sm" className="-ml-2 w-fit">
        <Link href={`/katalog?category=${v.category.slug}`}>
          <ChevronLeft aria-hidden />
          {name(v.category.name)}
        </Link>
      </Button>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-8">
          <div className="space-y-3">
            <div className="relative aspect-4/3 overflow-hidden rounded-3xl shadow-soft sm:aspect-video">
              <Cover src={shown?.mediumUrl ?? shown?.url ?? v.cover?.mediumUrl ?? v.cover?.url} className="absolute inset-0" />
            </div>
            {photos.length > 1 && layout !== "visual" && (
              <ul className="flex gap-2 overflow-x-auto pb-1">
                {photos.map((m, i) => (
                  <li key={m.id} className="shrink-0">
                    <button
                      type="button"
                      aria-label={t("photoOf", { n: i + 1 })}
                      aria-pressed={i === photo}
                      onClick={() => setPhoto(i)}
                      className={cn("block size-20 overflow-hidden rounded-2xl outline-none focus-visible:ring-4 focus-visible:ring-ring/40", i === photo && "ring-4 ring-primary")}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={m.thumbUrl ?? m.url} alt="" className="size-full object-cover" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="space-y-3">
            <p className="text-muted-foreground">{name(v.category.name)}</p>
            <div className="flex items-start justify-between gap-3">
              <h1 className="text-3xl leading-tight font-semibold md:text-4xl">{v.name}</h1>
              <FavoriteButton vendorId={v.id} name={v.name} className="shrink-0 bg-secondary" />
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-muted-foreground">
              {v.ratingCount > 0 ? (
                <span className="flex items-center gap-1.5">
                  <Stars value={v.ratingAvg} label={tc("ratingLabel", { avg: v.ratingAvg, count: v.ratingCount })} />
                  {v.ratingAvg} ({v.ratingCount})
                </span>
              ) : (
                <Badge variant="secondary">{tc("new")}</Badge>
              )}
              {v.isVerified && (
                <span className="flex items-center gap-1 font-semibold text-primary-ink">
                  <BadgeCheck aria-hidden className="size-5" />
                  {tc("verified")}
                </span>
              )}
              {where && (
                <span className="flex items-center gap-1">
                  <MapPin aria-hidden className="size-4" />
                  {where}
                </span>
              )}
            </div>
            {facts.length > 0 && (
              <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
                {facts.map(({ icon: Icon, label, value }, i) => (
                  <li key={`${label}-${i}`} className="rounded-2xl bg-card p-3 shadow-soft">
                    <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                      <Icon aria-hidden className="size-4" />
                      {label}
                    </p>
                    <p className="mt-0.5 font-semibold">{value}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {ORDER[layout].map((key) => sections[key] ? <div key={key}>{sections[key]}</div> : null)}
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <Panel className="space-y-3 p-5">
            {priceText ? <p className="text-2xl font-bold">{priceText}</p> : <p className="text-lg text-muted-foreground">{t("noPrice")}</p>}
            <p className="text-sm text-muted-foreground">{t(`cta.${layout}`)}</p>
            <InquirySheet slug={v.slug} vendorName={v.name} services={v.services} layout={layout} />
            <AddToWedding vendorId={v.id} />
            {v.phone && (
              <Button asChild variant="secondary" size="lg" className="w-full">
                <a href={`tel:${v.phone}`}>
                  <Phone aria-hidden />
                  {v.phone}
                </a>
              </Button>
            )}
            <div className="flex flex-wrap gap-2">
              {v.telegram && (
                <Button asChild variant="outline" size="sm">
                  <a href={`https://t.me/${v.telegram}`} target="_blank" rel="noopener noreferrer">
                    <Send aria-hidden />
                    {t("telegram")}
                  </a>
                </Button>
              )}
              {v.instagram && (
                <Button asChild variant="outline" size="sm">
                  <a href={`https://instagram.com/${v.instagram}`} target="_blank" rel="noopener noreferrer">
                    {t("instagram")}
                  </a>
                </Button>
              )}
              {mapUrl && (
                <Button asChild variant="outline" size="sm">
                  <a href={mapUrl} target="_blank" rel="noopener noreferrer">
                    <MapPin aria-hidden />
                    {t("map")}
                  </a>
                </Button>
              )}
            </div>
          </Panel>
        </aside>
      </div>
    </>
  );
}

type Fact = { icon: LucideIcon; label: string; value: string };

/** Sarlavha ostidagi asosiy faktlar — bo'lim turiga qarab */
function keyFacts(
  v: Vendor,
  layout: ProfileLayout,
  category: CategoryFull | undefined,
  locale: string,
  t: ReturnType<typeof useTranslations<"vendor">>,
  cap: string | null,
): Fact[] {
  const facts: Fact[] = [];
  const attr = (key: string, icon: LucideIcon) => {
    const d = category?.attributes.find((a) => a.key === key && a.scope === "vendor");
    const f = d ? formatAttr(d, (v.attributes as Record<string, unknown> | undefined)?.[key], locale, t("yes"), t("no")) : null;
    if (d && f) facts.push({ icon, label: locale === "ru" ? d.label.ru : d.label.uz, value: Array.isArray(f) ? f.slice(0, 3).join(", ") : f });
  };
  if (layout === "venue") {
    if (cap) facts.push({ icon: Users, label: t("facts.capacity"), value: cap });
    if (v.venue?.venueType) facts.push({ icon: Layers, label: t("facts.type"), value: locale === "ru" ? v.venue.venueType.name.ru : v.venue.venueType.name.uz });
    if (v.halls.length) facts.push({ icon: Layers, label: t("halls"), value: String(v.halls.length) });
    if (v.parkingSlots) facts.push({ icon: Car, label: t("facts.parking"), value: t("facts.places", { count: v.parkingSlots }) });
  } else {
    facts.push({ icon: UsersRound, label: t("facts.who"), value: v.teamSize > 1 ? t("team", { count: v.teamSize }) : t("solo") });
    if (layout === "fleet") {
      facts.push({ icon: Car, label: t("facts.cars"), value: String(v.services.length) });
      attr("with_driver", Car);
    } else if (layout === "product") {
      if (v.leadTimeDays != null) facts.push({ icon: CalendarClock, label: t("facts.lead"), value: t("facts.days", { count: v.leadTimeDays }) });
      if (v.deliveryAvailable) facts.push({ icon: Truck, label: t("facts.delivery"), value: t("yes") });
    } else if (layout === "visual") {
      attr("delivery_days", Clock);
    } else if (layout === "performer") {
      attr("experience_years", Clock);
      attr("set_minutes", Clock);
    }
    // Filtrlanadigan asosiy xususiyatlar o'z nomi bilan: "Janrlar: Pop, Xalq"
    for (const d of (category?.attributes ?? []).filter((a) => a.scope === "vendor" && a.filterable && (a.type === "select" || a.type === "multiselect"))) {
      if (facts.length >= 5) break;
      attr(d.key, BadgeCheck);
    }
  }
  return facts.slice(0, 6);
}

/** Xizmatlar: avtoparkda mashina kartalari, mahsulotda tovar kartalari, boshqalarda paketlar ro'yxati */
function ServiceList({ services, defs, layout }: { services: Service[]; defs: AttrDef[]; layout: ProfileLayout }) {
  const t = useTranslations("vendor");
  const locale = useLocale() as Locale;
  const grid = layout === "fleet" || layout === "product";
  return (
    <ul className={cn(grid ? "grid gap-3 sm:grid-cols-2" : "space-y-3")}>
      {services.map((s) => {
        const text = locale === "ru" ? s.descriptionRu || s.descriptionUz : s.descriptionUz;
        return (
          <li key={s.id} className="flex flex-col gap-2 rounded-3xl bg-card p-4 shadow-soft">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="flex items-center gap-2 text-lg font-semibold">
                {layout === "fleet" && <Car aria-hidden className="size-5 text-primary-ink" />}
                {locale === "ru" ? s.nameRu || s.nameUz : s.nameUz}
              </p>
              <p className="font-bold">
                {s.price ? `${formatSom(s.price, locale)} · ${t(`unit.${s.priceUnit}`)}` : t("noPrice")}
              </p>
            </div>
            {defs.length > 0 && <AttributeView defs={defs} values={s.attributes} compact />}
            {s.minQuantity ? <p className="text-sm text-muted-foreground">{t("minUnit.min", { count: s.minQuantity, unit: t(`minUnit.${s.priceUnit}`) })}</p> : null}
            {text && <p className="whitespace-pre-line text-muted-foreground">{text}</p>}
          </li>
        );
      })}
    </ul>
  );
}
