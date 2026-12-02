"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { Map } from "@/components/map/map";
import { MoneyField } from "@/components/app/money-field";
import { PhoneField } from "@/components/app/phone-field";
import { Panel } from "@/components/app/panel";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useSetFeatures, useUpdateVendor } from "@/lib/api/business";
import type { Schemas } from "@/lib/api/client";
import { useRegions } from "@/lib/api/hooks";
import { useFeatures } from "@/lib/api/market";
import { useErrorText } from "@/lib/use-error-text";

const NONE = "none";
const trigger = "h-12! w-full rounded-full bg-card px-4 text-base";

const num = (v: string) => (v.trim() ? Number(v.replace(",", ".")) : null);

export function ProfileTab({ vendor }: { vendor: Schemas["VendorOwnerOut"] }) {
  const t = useTranslations("biz");
  const tp = useTranslations("biz.p");
  const locale = useLocale();
  const errorText = useErrorText();
  const regions = useRegions();
  const features = useFeatures();
  const update = useUpdateVendor();
  const setFeatures = useSetFeatures();
  const isVenue = vendor.category.kind === "venue";

  const [name, setName] = useState(vendor.name);
  const [descUz, setDescUz] = useState(vendor.descriptionUz ?? "");
  const [descRu, setDescRu] = useState(vendor.descriptionRu ?? "");
  const [regionId, setRegionId] = useState<string>(vendor.region ? String(vendor.region.id) : NONE);
  const [districtId, setDistrictId] = useState<string>(vendor.district ? String(vendor.district.id) : NONE);
  const [address, setAddress] = useState(vendor.address ?? "");
  const [phone, setPhone] = useState(vendor.phone ? vendor.phone.replace(/\D/g, "").slice(-9) : "");
  const [telegram, setTelegram] = useState(vendor.telegram ?? "");
  const [instagram, setInstagram] = useState(vendor.instagram ?? "");
  const [priceFrom, setPriceFrom] = useState<number | null>(vendor.priceFrom);
  const [priceTo, setPriceTo] = useState<number | null>(vendor.priceTo);
  const [homeVisit, setHomeVisit] = useState(vendor.homeVisit);
  const [teamSize, setTeamSize] = useState(vendor.teamSize);
  const isProduct = vendor.category.kind === "product";
  const [lat, setLat] = useState(vendor.lat?.toString() ?? "");
  const [lng, setLng] = useState(vendor.lng?.toString() ?? "");
  const [featureIds, setFeatureIds] = useState<number[]>(vendor.featureIds);
  const [errors, setErrors] = useState<{ name?: boolean; phone?: boolean; price?: boolean }>({});
  const [saved, setSaved] = useState(false);

  const regionList = regions.data ?? [];
  const districts = regionList.find((r) => String(r.id) === regionId)?.districts ?? [];
  const nm = (n: { uz: string; ru: string }) => (locale === "ru" ? n.ru : n.uz);
  const scope = isVenue ? "venue" : "vendor";
  const featureList = (features.data ?? []).filter((f) => f.scope === scope);
  const busy = update.isPending || setFeatures.isPending;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const next = {
      name: name.trim().length < 2,
      phone: phone.length > 0 && phone.length !== 9,
      price: priceFrom !== null && priceTo !== null && priceFrom > priceTo,
    };
    if (next.name || next.phone || next.price) {
      setErrors(next);
      return;
    }
    setSaved(false);
    try {
      await update.mutateAsync({
        name: name.trim(),
        descriptionUz: descUz.trim() || null,
        descriptionRu: descRu.trim() || null,
        regionId: regionId === NONE ? null : Number(regionId),
        districtId: districtId === NONE ? null : Number(districtId),
        address: address.trim() || null,
        phone: phone ? `+998${phone}` : null,
        telegram: telegram.trim() || null,
        instagram: instagram.trim() || null,
        priceFrom,
        priceTo,
        homeVisit: isProduct ? false : homeVisit,
        teamSize: isVenue ? 1 : teamSize,
        lat: num(lat),
        lng: num(lng),
      });
      if (JSON.stringify([...featureIds].sort()) !== JSON.stringify([...vendor.featureIds].sort())) {
        await setFeatures.mutateAsync(featureIds);
      }
      setSaved(true);
    } catch {
      // Xato `update.error` / `setFeatures.error` orqali ekranda koʻrsatiladi
    }
  }

  return (
    <Panel className="mt-3">
      <form noValidate onSubmit={submit} className="p-5">
        <FieldGroup className="gap-4">
          <Field data-invalid={errors.name || undefined}>
            <FieldLabel htmlFor="pr-name" className="text-base">{tp("name")}</FieldLabel>
            <Input id="pr-name" value={name} maxLength={150} aria-invalid={errors.name} onChange={(e) => { setName(e.target.value); setErrors((p) => ({ ...p, name: false })); }} className="h-12" />
            {errors.name && <p className="text-sm font-semibold text-destructive">{t("needName")}</p>}
          </Field>
          <Field>
            <FieldLabel htmlFor="pr-desc-uz" className="text-base">{tp("descUz")}</FieldLabel>
            <textarea id="pr-desc-uz" rows={5} maxLength={5000} value={descUz} onChange={(e) => setDescUz(e.target.value)} className="w-full rounded-3xl border border-input bg-background px-4 py-3 text-base outline-none focus-visible:ring-4 focus-visible:ring-ring/30" />
          </Field>
          <Field>
            <FieldLabel htmlFor="pr-desc-ru" className="text-base">{tp("descRu")}</FieldLabel>
            <textarea id="pr-desc-ru" rows={4} maxLength={5000} value={descRu} onChange={(e) => setDescRu(e.target.value)} className="w-full rounded-3xl border border-input bg-background px-4 py-3 text-base outline-none focus-visible:ring-4 focus-visible:ring-ring/30" />
            <p className="text-sm text-muted-foreground">{tp("descHint")}</p>
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="pr-region" className="text-base">{tp("region")}</FieldLabel>
              <Select value={regionId} onValueChange={(v) => { setRegionId(v); setDistrictId(NONE); }}>
                <SelectTrigger id="pr-region" className={trigger}><SelectValue placeholder={tp("regionPh")} /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>—</SelectItem>
                  {regionList.map((r) => (<SelectItem key={r.id} value={String(r.id)}>{nm(r.name)}</SelectItem>))}
                </SelectContent>
              </Select>
            </Field>
            <Field>
              <FieldLabel htmlFor="pr-district" className="text-base">{tp("district")}</FieldLabel>
              <Select value={districtId} onValueChange={setDistrictId} disabled={districts.length === 0}>
                <SelectTrigger id="pr-district" className={trigger}><SelectValue placeholder={tp("districtPh")} /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>—</SelectItem>
                  {districts.map((d) => (<SelectItem key={d.id} value={String(d.id)}>{nm(d.name)}</SelectItem>))}
                </SelectContent>
              </Select>
            </Field>
          </div>
          <Field>
            <FieldLabel htmlFor="pr-address" className="text-base">{tp("address")}</FieldLabel>
            <Input id="pr-address" value={address} maxLength={300} onChange={(e) => setAddress(e.target.value)} className="h-12" />
          </Field>
          <Field data-invalid={errors.phone || undefined}>
            <FieldLabel htmlFor="pr-phone" className="text-base">{tp("phone")}</FieldLabel>
            <PhoneField id="pr-phone" value={phone} onChange={(v) => { setPhone(v); setErrors((p) => ({ ...p, phone: false })); }} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="pr-tg" className="text-base">{tp("telegram")}</FieldLabel>
              <Input id="pr-tg" value={telegram} maxLength={100} placeholder="username" onChange={(e) => setTelegram(e.target.value)} className="h-12" />
            </Field>
            <Field>
              <FieldLabel htmlFor="pr-ig" className="text-base">{tp("instagram")}</FieldLabel>
              <Input id="pr-ig" value={instagram} maxLength={100} placeholder="username" onChange={(e) => setInstagram(e.target.value)} className="h-12" />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field data-invalid={errors.price || undefined}>
              <FieldLabel htmlFor="pr-from" className="text-base">{tp("priceFrom")}</FieldLabel>
              <MoneyField id="pr-from" value={priceFrom} onChange={(v) => { setPriceFrom(v); setErrors((p) => ({ ...p, price: false })); }} />
            </Field>
            <Field data-invalid={errors.price || undefined}>
              <FieldLabel htmlFor="pr-to" className="text-base">{tp("priceTo")}</FieldLabel>
              <MoneyField id="pr-to" value={priceTo} onChange={(v) => { setPriceTo(v); setErrors((p) => ({ ...p, price: false })); }} />
            </Field>
          </div>
          {errors.price && <p className="-mt-2 text-sm font-semibold text-destructive">{tp("priceOrder")}</p>}
          {!isVenue && (
            <fieldset className="space-y-2">
              <legend className="text-base font-semibold">{tp("who")}</legend>
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant={teamSize === 1 ? "default" : "secondary"} aria-pressed={teamSize === 1} onClick={() => setTeamSize(1)}>
                  {tp("solo")}
                </Button>
                <Button type="button" variant={teamSize > 1 ? "default" : "secondary"} aria-pressed={teamSize > 1} onClick={() => setTeamSize(Math.max(teamSize, 2))}>
                  {tp("team")}
                </Button>
              </div>
              {teamSize > 1 && (
                <Field>
                  <FieldLabel htmlFor="pr-team" className="text-base">{tp("teamSize")}</FieldLabel>
                  <Input id="pr-team" inputMode="numeric" value={String(teamSize)} onChange={(e) => setTeamSize(Math.min(500, Math.max(2, Number(e.target.value.replace(/\D/g, "")) || 2)))} className="h-12 max-w-32 bg-background" />
                </Field>
              )}
            </fieldset>
          )}
          {!isVenue && !isProduct && (
            <label className="flex items-center gap-3 text-base font-semibold">
              <Checkbox checked={homeVisit} onCheckedChange={(v) => setHomeVisit(v === true)} className="size-6" />
              {tp("homeVisit")}
            </label>
          )}
          {featureList.length > 0 && (
            <fieldset className="space-y-2">
              <legend className="mb-1 text-base font-semibold">{tp("features")}</legend>
              {featureList.map((f) => (
                <label key={f.id} className="flex items-center gap-3">
                  <Checkbox
                    checked={featureIds.includes(f.id)}
                    onCheckedChange={(v) => setFeatureIds(v === true ? [...featureIds, f.id] : featureIds.filter((x) => x !== f.id))}
                    className="size-6"
                  />
                  {nm(f.name)}
                </label>
              ))}
            </fieldset>
          )}
          <details className="rounded-2xl bg-secondary/60 px-4 py-3">
            <summary className="cursor-pointer font-semibold">{tp("coords")}</summary>
            <p className="mt-3 text-sm text-muted-foreground">{tp("mapHint")}</p>
            <div className="mt-2 overflow-hidden rounded-2xl">
              <Map
                lat={num(lat)}
                lng={num(lng)}
                onPick={(a, b) => {
                  setLat(String(a));
                  setLng(String(b));
                }}
              />
            </div>
            {(lat || lng) && (
              <Button type="button" variant="ghost" size="sm" className="mt-2" onClick={() => { setLat(""); setLng(""); }}>
                {tp("mapClear")}
              </Button>
            )}
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="pr-lat">{tp("lat")}</FieldLabel>
                <Input id="pr-lat" inputMode="decimal" value={lat} placeholder="41.311" onChange={(e) => setLat(e.target.value.replace(/[^\d.,-]/g, ""))} className="h-12 bg-background" />
              </Field>
              <Field>
                <FieldLabel htmlFor="pr-lng">{tp("lng")}</FieldLabel>
                <Input id="pr-lng" inputMode="decimal" value={lng} placeholder="69.279" onChange={(e) => setLng(e.target.value.replace(/[^\d.,-]/g, ""))} className="h-12 bg-background" />
              </Field>
            </div>
          </details>
          {(update.isError || setFeatures.isError) && (
            <p role="alert" className="font-semibold text-destructive">{errorText(update.error ?? setFeatures.error)}</p>
          )}
          {saved && !busy && <p role="status" className="font-semibold text-success">{t("saved")}</p>}
          <Button type="submit" size="lg" disabled={busy}>{t("save")}</Button>
        </FieldGroup>
      </form>
    </Panel>
  );
}
