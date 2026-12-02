"use client";

import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { PageHeader } from "@/components/app/page-header";
import { ErrorScreen, LoadingScreen } from "@/components/app/status-screen";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useOwnVendor, useVendorStats } from "@/lib/api/business";
import { useCategories } from "@/lib/api/market";
import { defsFor, type ProfileLayout } from "@/lib/attributes";
import { useErrorText } from "@/lib/use-error-text";
import { AttributesTab } from "./attributes-tab";
import { BusyTab } from "./busy-tab";
import { DeliveryTab } from "./delivery-tab";
import { InquiriesTab } from "./inquiries-tab";
import { Onboarding } from "./onboarding";
import { PhotosTab } from "./photos-tab";
import { ProfileTab } from "./profile-tab";
import { ReviewsTab } from "./reviews-tab";
import { ServicesTab } from "./services-tab";
import { StatusBanner } from "./status-banner";
import { VenueTab } from "./venue-tab";

export function BusinessView() {
  const t = useTranslations("biz");
  const errorText = useErrorText();
  const vendor = useOwnVendor();
  const stats = useVendorStats();
  const categories = useCategories();
  const params = useSearchParams();

  if (vendor.isError) return <ErrorScreen message={errorText(vendor.error)} onRetry={() => vendor.refetch()} />;
  if (vendor.data === undefined) return <LoadingScreen />;
  if (vendor.data === null) return <Onboarding />;

  const v = vendor.data;
  const category = categories.data?.find((c) => c.slug === v.category.slug);
  const layout: ProfileLayout = category?.profileLayout ?? "service";
  const vendorDefs = defsFor(category, "vendor");
  const servicesLabel = { product: "tabs.products", fleet: "tabs.fleet", performer: "tabs.programs" }[layout as string] ?? "tabs.services";
  const isVenue = v.category.kind === "venue";
  const isProduct = v.category.kind === "product";
  const s = stats.data;
  const cards = [
    { label: t("stats.views"), value: String(s?.viewCount ?? v.viewCount) },
    { label: t("stats.favorites"), value: String(s?.favorites ?? 0) },
    { label: t("stats.inquiries"), value: String(s?.inquiriesByStatus.new ?? 0) },
    { label: t("stats.rating"), value: s && s.ratingCount > 0 ? `${s.ratingAvg} (${s.ratingCount})` : t("noRating") },
  ];

  return (
    <>
      <PageHeader title={v.name} hint={t("hint")} />
      <StatusBanner vendor={v} />
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="rounded-3xl bg-card p-4 shadow-soft">
            <dt className="text-sm text-muted-foreground">{c.label}</dt>
            <dd className="mt-1 text-2xl font-bold">{c.value}</dd>
          </div>
        ))}
      </dl>
      <Tabs defaultValue={params.get("tab") ?? "profile"}>
        <TabsList className="h-auto w-full flex-wrap justify-start gap-1">
          <TabsTrigger value="profile">{t("tabs.profile")}</TabsTrigger>
          {isVenue && <TabsTrigger value="venue">{t("tabs.venue")}</TabsTrigger>}
          {vendorDefs.length > 0 && <TabsTrigger value="attrs">{t(`at.title.${layout}`)}</TabsTrigger>}
          <TabsTrigger value="services">{t(servicesLabel as "tabs.services")}</TabsTrigger>
          {isProduct && <TabsTrigger value="delivery">{t("tabs.delivery")}</TabsTrigger>}
          <TabsTrigger value="photos">{t("tabs.photos")}</TabsTrigger>
          <TabsTrigger value="busy">{t("tabs.busy")}</TabsTrigger>
          <TabsTrigger value="inquiries">{t("tabs.inquiries")}</TabsTrigger>
          <TabsTrigger value="reviews">{t("tabs.reviews")}</TabsTrigger>
        </TabsList>
        <TabsContent value="profile">
          <ProfileTab key={v.id} vendor={v} />
        </TabsContent>
        {isVenue && (
          <TabsContent value="venue">
            <VenueTab vendor={v} />
          </TabsContent>
        )}
        {vendorDefs.length > 0 && (
          <TabsContent value="attrs">
            <AttributesTab key={v.id} vendor={v} defs={vendorDefs} layout={layout} />
          </TabsContent>
        )}
        <TabsContent value="services">
          <ServicesTab vendor={v} />
        </TabsContent>
        {isProduct && (
          <TabsContent value="delivery">
            <DeliveryTab key={v.id} vendor={v} />
          </TabsContent>
        )}
        <TabsContent value="photos">
          <PhotosTab vendor={v} />
        </TabsContent>
        <TabsContent value="busy">
          <BusyTab vendor={v} />
        </TabsContent>
        <TabsContent value="inquiries">
          <InquiriesTab />
        </TabsContent>
        <TabsContent value="reviews">
          <ReviewsTab pending={s?.pendingReviews ?? 0} />
        </TabsContent>
      </Tabs>
    </>
  );
}
