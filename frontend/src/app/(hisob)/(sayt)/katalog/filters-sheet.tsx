"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { MoneyField } from "@/components/app/money-field";
import { ResponsiveSheet } from "@/components/app/responsive-sheet";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useFeatures, useVenueTypes, type VendorFilters } from "@/lib/api/market";
import { useRegions } from "@/lib/api/hooks";
import { SLOTS } from "@/lib/slots";

const ANY = "any";
const trigger = "h-12! w-full rounded-full bg-card px-4 text-base";

type Draft = Pick<
  VendorFilters,
  "regionId" | "priceMax" | "capacity" | "venueTypeId" | "featureIds" | "homeVisit" | "date" | "slot" | "minRating"
>;

export function activeFilterCount(f: VendorFilters): number {
  return [f.regionId, f.priceMax, f.capacity, f.venueTypeId, f.date, f.minRating].filter((v) => v !== null && v !== "").length
    + f.featureIds.length + (f.homeVisit ? 1 : 0);
}

export function FiltersSheet({
  filters,
  isVenue,
  onApply,
}: {
  filters: VendorFilters;
  isVenue: boolean;
  onApply: (draft: Draft) => void;
}) {
  const t = useTranslations("catalog");
  const [open, setOpen] = useState(false);
  const count = activeFilterCount(filters);
  return (
    <ResponsiveSheet
      open={open}
      onOpenChange={setOpen}
      title={t("filtersTitle")}
      description={t("filtersText")}
      trigger={
        <Button variant="secondary" size="lg">
          <SlidersHorizontal aria-hidden />
          {t("filters")}
          {count > 0 && <span className="rounded-full bg-primary px-2 text-sm text-white">{count}</span>}
        </Button>
      }
    >
      {open && (
        <FiltersForm
          filters={filters}
          isVenue={isVenue}
          onApply={(d) => {
            onApply(d);
            setOpen(false);
          }}
        />
      )}
    </ResponsiveSheet>
  );
}

function FiltersForm({ filters, isVenue, onApply }: { filters: VendorFilters; isVenue: boolean; onApply: (d: Draft) => void }) {
  const t = useTranslations("catalog");
  const ts = useTranslations("slots");
  const locale = useLocale();
  const regions = useRegions();
  const venueTypes = useVenueTypes();
  const features = useFeatures();
  const [d, setD] = useState<Draft>({
    regionId: filters.regionId,
    priceMax: filters.priceMax,
    capacity: filters.capacity,
    venueTypeId: filters.venueTypeId,
    featureIds: filters.featureIds,
    homeVisit: filters.homeVisit,
    date: filters.date,
    slot: filters.slot,
    minRating: filters.minRating,
  });
  const name = (n: { uz: string; ru: string }) => (locale === "ru" ? n.ru : n.uz);
  const scope = isVenue ? "venue" : "vendor";
  const list = (features.data ?? []).filter((f) => f.scope === scope);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onApply(d);
      }}
    >
      <FieldGroup className="gap-4">
        <Field>
          <FieldLabel htmlFor="f-region" className="text-base">
            {t("region")}
          </FieldLabel>
          <Select value={d.regionId === null ? ANY : String(d.regionId)} onValueChange={(v) => setD({ ...d, regionId: v === ANY ? null : Number(v) })}>
            <SelectTrigger id="f-region" className={trigger}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ANY}>{t("regionAll")}</SelectItem>
              {(regions.data ?? []).map((r) => (
                <SelectItem key={r.id} value={String(r.id)}>
                  {name(r.name)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        {isVenue && (
          <>
            <Field>
              <FieldLabel htmlFor="f-capacity" className="text-base">
                {t("capacity")}
              </FieldLabel>
              <Input
                id="f-capacity"
                inputMode="numeric"
                value={d.capacity ?? ""}
                placeholder="300"
                onChange={(e) => {
                  const digits = e.target.value.replace(/\D/g, "").slice(0, 5);
                  setD({ ...d, capacity: digits ? Math.min(20000, Number(digits)) : null });
                }}
                className="h-12"
              />
              <p className="text-sm text-muted-foreground">{t("capacityHint")}</p>
            </Field>
            <Field>
              <FieldLabel htmlFor="f-type" className="text-base">
                {t("venueType")}
              </FieldLabel>
              <Select
                value={d.venueTypeId === null ? ANY : String(d.venueTypeId)}
                onValueChange={(v) => setD({ ...d, venueTypeId: v === ANY ? null : Number(v) })}
              >
                <SelectTrigger id="f-type" className={trigger}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ANY}>{t("typeAll")}</SelectItem>
                  {(venueTypes.data ?? []).map((v) => (
                    <SelectItem key={v.id} value={String(v.id)}>
                      {name(v.name)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </>
        )}
        <Field>
          <FieldLabel htmlFor="f-price" className="text-base">
            {t("priceMax")}
          </FieldLabel>
          <MoneyField id="f-price" value={d.priceMax} onChange={(v) => setD({ ...d, priceMax: v })} />
          <p className="text-sm text-muted-foreground">{t("priceMaxHint")}</p>
        </Field>
        <Field>
          <FieldLabel htmlFor="f-date" className="text-base">
            {t("date")}
          </FieldLabel>
          <Input id="f-date" type="date" value={d.date} onChange={(e) => setD({ ...d, date: e.target.value })} className="h-12" />
          <p className="text-sm text-muted-foreground">{t("dateHint")}</p>
          {d.date && (
            <div role="group" aria-label={ts("any")} className="flex flex-wrap gap-2 pt-1">
              {(["", ...SLOTS] as const).map((sl) => (
                <Button key={sl || "any"} type="button" size="sm" variant={d.slot === sl ? "default" : "secondary"} aria-pressed={d.slot === sl} onClick={() => setD({ ...d, slot: sl })}>
                  {sl ? ts(sl) : ts("any")}
                </Button>
              ))}
            </div>
          )}
        </Field>
        <Field>
          <FieldLabel htmlFor="f-rating" className="text-base">
            {t("minRating")}
          </FieldLabel>
          <Select value={d.minRating === null ? ANY : String(d.minRating)} onValueChange={(v) => setD({ ...d, minRating: v === ANY ? null : Number(v) })}>
            <SelectTrigger id="f-rating" className={trigger}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ANY}>{t("ratingAny")}</SelectItem>
              {[3, 4, 4.5].map((r) => (
                <SelectItem key={r} value={String(r)}>
                  {r}+
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        {!isVenue && (
          <label className="flex items-center gap-3 text-base font-semibold">
            <Checkbox checked={d.homeVisit} onCheckedChange={(v) => setD({ ...d, homeVisit: v === true })} className="size-6" />
            {t("homeVisit")}
          </label>
        )}
        {list.length > 0 && (
          <fieldset className="space-y-2">
            <legend className="mb-1 text-base font-semibold">{t("features")}</legend>
            {list.map((f) => (
              <label key={f.id} className="flex items-center gap-3">
                <Checkbox
                  checked={d.featureIds.includes(f.id)}
                  onCheckedChange={(v) =>
                    setD({ ...d, featureIds: v === true ? [...d.featureIds, f.id].slice(0, 10) : d.featureIds.filter((x) => x !== f.id) })
                  }
                  className="size-6"
                />
                {name(f.name)}
              </label>
            ))}
          </fieldset>
        )}
        <Button type="submit" size="lg" className="w-full">
          {t("apply")}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="lg"
          className="w-full"
          onClick={() =>
            setD({ regionId: null, priceMax: null, capacity: null, venueTypeId: null, featureIds: [], homeVisit: false, date: "", slot: "", minRating: null })
          }
        >
          {t("reset")}
        </Button>
      </FieldGroup>
    </form>
  );
}
