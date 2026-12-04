"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { MoneyField } from "@/components/app/money-field";
import { Panel } from "@/components/app/panel";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useSetDeliveryZones, useUpdateVendor } from "@/lib/api/business";
import type { Schemas } from "@/lib/api/client";
import { useRegions } from "@/lib/api/hooks";
import { useErrorText } from "@/lib/use-error-text";

const WHOLE = "all";
type Zone = { key: number; regionId: string; districtId: string; price: number | null };

/** Mahsulot (tort, salat...) uchun: olib ketish, yetkazib berish, buyurtma muddati va tuman boʻyicha yetkazish narxi. */
export function DeliveryTab({ vendor }: { vendor: Schemas["VendorOwnerOut"] }) {
  const t = useTranslations("biz.dl");
  const tc = useTranslations("common");
  const locale = useLocale();
  const errorText = useErrorText();
  const regions = useRegions();
  const updateVendor = useUpdateVendor();
  const setZones = useSetDeliveryZones();

  const [pickup, setPickup] = useState(vendor.pickupAvailable);
  const [delivery, setDelivery] = useState(vendor.deliveryAvailable);
  const [lead, setLead] = useState(vendor.leadTimeDays != null ? String(vendor.leadTimeDays) : "");
  const [note, setNote] = useState(vendor.deliveryNote ?? "");
  const [zones, setLocalZones] = useState<Zone[]>(
    vendor.deliveryZones.map((z, i) => ({ key: i, regionId: String(z.region.id), districtId: z.district ? String(z.district.id) : WHOLE, price: z.price })),
  );
  const [nextKey, setNextKey] = useState(vendor.deliveryZones.length);
  const [saved, setSaved] = useState(false);
  const [needOne, setNeedOne] = useState(false);
  const nm = (n: { uz: string; ru: string }) => (locale === "ru" ? n.ru : n.uz);
  const regionList = regions.data ?? [];
  const busy = updateVendor.isPending || setZones.isPending;
  const patchZone = (key: number, p: Partial<Zone>) => {
    setSaved(false);
    setLocalZones((zs) => zs.map((z) => (z.key === key ? { ...z, ...p } : z)));
  };

  function addZone() {
    const first = regionList.find((r) => String(r.id) === String(vendor.region?.id)) ?? regionList[0];
    if (!first) return;
    setSaved(false);
    setLocalZones((zs) => [...zs, { key: nextKey, regionId: String(first.id), districtId: WHOLE, price: null }]);
    setNextKey(nextKey + 1);
  }

  async function save() {
    if (!pickup && !delivery) {
      setNeedOne(true);
      return;
    }
    setNeedOne(false);
    setSaved(false);
    try {
      await updateVendor.mutateAsync({
        pickupAvailable: pickup,
        deliveryAvailable: delivery,
        leadTimeDays: lead ? Number(lead) : null,
        deliveryNote: note.trim() || null,
      });
      // Yetkazish yoʻq boʻlsa hududlar ham tozalanadi
      await setZones.mutateAsync({
        zones: delivery
          ? zones.map((z) => ({ regionId: Number(z.regionId), districtId: z.districtId === WHOLE ? null : Number(z.districtId), price: z.price }))
          : [],
      });
      if (!delivery) setLocalZones([]);
      setSaved(true);
    } catch {
      /* xato quyida koʻrsatiladi */
    }
  }

  return (
    <div className="mt-3">
      <Panel title={t("title")}>
        <FieldGroup className="gap-4 px-5 pb-5">
          <p className="text-muted-foreground">{t("hint")}</p>
          <label className="flex items-center gap-3 text-base font-semibold">
            <Checkbox checked={pickup} onCheckedChange={(v) => { setPickup(v === true); setSaved(false); }} className="size-6" />
            {t("pickup")}
          </label>
          <label className="flex items-center gap-3 text-base font-semibold">
            <Checkbox checked={delivery} onCheckedChange={(v) => { setDelivery(v === true); setSaved(false); }} className="size-6" />
            {t("delivery")}
          </label>
          <Field>
            <FieldLabel htmlFor="dl-lead" className="text-base">{t("lead")}</FieldLabel>
            <Input id="dl-lead" inputMode="numeric" value={lead} onChange={(e) => { setLead(e.target.value.replace(/\D/g, "").slice(0, 3)); setSaved(false); }} className="h-12 max-w-40" />
            <p className="text-sm text-muted-foreground">{t("leadHint")}</p>
          </Field>

          {delivery && (
            <section aria-labelledby="dl-zones" className="space-y-3">
              <div>
                <h3 id="dl-zones" className="text-base font-semibold">{t("zones")}</h3>
                <p className="text-sm text-muted-foreground">{t("zonesHint")}</p>
              </div>
              <ul className="space-y-3">
                {zones.map((z) => {
                  const districts = regionList.find((r) => String(r.id) === z.regionId)?.districts ?? [];
                  return (
                    <li key={z.key} className="grid gap-2 rounded-2xl bg-secondary/60 p-3 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end">
                      <Field>
                        <FieldLabel className="text-sm">{t("region")}</FieldLabel>
                        <Select value={z.regionId} onValueChange={(v) => patchZone(z.key, { regionId: v, districtId: WHOLE })}>
                          <SelectTrigger aria-label={t("region")} className="h-11! w-full rounded-full bg-card px-4"><SelectValue /></SelectTrigger>
                          <SelectContent>{regionList.map((r) => (<SelectItem key={r.id} value={String(r.id)}>{nm(r.name)}</SelectItem>))}</SelectContent>
                        </Select>
                      </Field>
                      <Field>
                        <FieldLabel className="text-sm">{t("district")}</FieldLabel>
                        <Select value={z.districtId} onValueChange={(v) => patchZone(z.key, { districtId: v })}>
                          <SelectTrigger aria-label={t("district")} className="h-11! w-full rounded-full bg-card px-4"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value={WHOLE}>{t("wholeRegion")}</SelectItem>
                            {districts.map((d) => (<SelectItem key={d.id} value={String(d.id)}>{nm(d.name)}</SelectItem>))}
                          </SelectContent>
                        </Select>
                      </Field>
                      <Field>
                        <FieldLabel htmlFor={`dl-price-${z.key}`} className="text-sm">{t("price")}</FieldLabel>
                        <MoneyField id={`dl-price-${z.key}`} placeholder={t("agree")} value={z.price} onChange={(v) => patchZone(z.key, { price: v })} />
                      </Field>
                      <Button type="button" size="icon" variant="ghost" aria-label={t("removeZone")} onClick={() => { setSaved(false); setLocalZones((zs) => zs.filter((x) => x.key !== z.key)); }}>
                        <Trash2 aria-hidden />
                      </Button>
                    </li>
                  );
                })}
              </ul>
              <Button type="button" variant="secondary" onClick={addZone}>
                <Plus aria-hidden />
                {t("addZone")}
              </Button>
            </section>
          )}

          <Field>
            <FieldLabel htmlFor="dl-note" className="text-base">{t("note")}</FieldLabel>
            <Input id="dl-note" value={note} maxLength={300} onChange={(e) => { setNote(e.target.value); setSaved(false); }} className="h-12" />
            <p className="text-sm text-muted-foreground">{t("noteHint")}</p>
          </Field>

          {needOne && <p role="alert" className="font-semibold text-destructive">{t("needOne")}</p>}
          {(updateVendor.isError || setZones.isError) && <p role="alert" className="font-semibold text-destructive">{errorText(updateVendor.error ?? setZones.error)}</p>}
          {saved && <p role="status" className="font-semibold text-primary-ink">{t("saved")}</p>}
          <Button type="button" size="lg" disabled={busy} onClick={save}>{tc(busy ? "saving" : "save")}</Button>
        </FieldGroup>
      </Panel>
    </div>
  );
}
