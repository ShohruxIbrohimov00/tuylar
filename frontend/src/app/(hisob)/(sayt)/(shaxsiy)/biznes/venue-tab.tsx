"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { MoneyField } from "@/components/app/money-field";
import { Panel } from "@/components/app/panel";
import { ResponsiveSheet } from "@/components/app/responsive-sheet";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useDeleteHall, useSaveHall, useSetVenue } from "@/lib/api/business";
import type { Schemas } from "@/lib/api/client";
import { useVenueTypes } from "@/lib/api/market";
import { formatSom } from "@/lib/format";
import { useErrorText } from "@/lib/use-error-text";
import type { Locale } from "@/i18n/config";

const trigger = "h-12! w-full rounded-full bg-card px-4 text-base";
const digits = (v: string, max = 5) => v.replace(/\D/g, "").slice(0, max);

export function VenueTab({ vendor }: { vendor: Schemas["VendorOwnerOut"] }) {
  const t = useTranslations("biz");
  const tv = useTranslations("biz.v");
  const locale = useLocale() as Locale;
  const errorText = useErrorText();
  const types = useVenueTypes();
  const setVenue = useSetVenue();
  const remove = useDeleteHall();
  const venue = vendor.venue;
  const [typeId, setTypeId] = useState(venue?.venueType ? String(venue.venueType.id) : "");
  const [capMin, setCapMin] = useState(venue?.capacityMin?.toString() ?? "");
  const [capMax, setCapMax] = useState(venue?.capacityMax?.toString() ?? "");
  const [perPerson, setPerPerson] = useState<number | null>(venue?.pricePerPersonFrom ?? null);
  const [parking, setParking] = useState(vendor.parkingSlots?.toString() ?? "");
  const [rangeError, setRangeError] = useState(false);
  const [saved, setSaved] = useState(false);
  const [sheet, setSheet] = useState<{ open: boolean; hall: Schemas["HallOut"] | null }>({ open: false, hall: null });

  return (
    <div className="mt-3 space-y-4">
      <Panel title={tv("title")}>
        <form
          noValidate
          className="p-5 pt-3"
          onSubmit={(e) => {
            e.preventDefault();
            const min = capMin ? Number(capMin) : null;
            const max = capMax ? Number(capMax) : null;
            if (min !== null && max !== null && min > max) {
              setRangeError(true);
              return;
            }
            setSaved(false);
            setVenue.mutate(
              { venueTypeId: typeId ? Number(typeId) : null, capacityMin: min, capacityMax: max, pricePerPersonFrom: perPerson, parkingSlots: parking ? Number(parking) : null },
              { onSuccess: () => setSaved(true) },
            );
          }}
        >
          <FieldGroup className="gap-4">
            <Field>
              <FieldLabel htmlFor="vn-type" className="text-base">{tv("type")}</FieldLabel>
              <Select value={typeId} onValueChange={setTypeId}>
                <SelectTrigger id="vn-type" className={trigger}><SelectValue placeholder={tv("typePh")} /></SelectTrigger>
                <SelectContent>
                  {(types.data ?? []).map((x) => (<SelectItem key={x.id} value={String(x.id)}>{locale === "ru" ? x.name.ru : x.name.uz}</SelectItem>))}
                </SelectContent>
              </Select>
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field data-invalid={rangeError || undefined}>
                <FieldLabel htmlFor="vn-min" className="text-base">{tv("capMin")}</FieldLabel>
                <Input id="vn-min" inputMode="numeric" value={capMin} onChange={(e) => { setCapMin(digits(e.target.value)); setRangeError(false); }} className="h-12" />
              </Field>
              <Field data-invalid={rangeError || undefined}>
                <FieldLabel htmlFor="vn-max" className="text-base">{tv("capMax")}</FieldLabel>
                <Input id="vn-max" inputMode="numeric" value={capMax} onChange={(e) => { setCapMax(digits(e.target.value)); setRangeError(false); }} className="h-12" />
              </Field>
            </div>
            {rangeError && <p className="-mt-2 text-sm font-semibold text-destructive">{tv("capRange")}</p>}
            <Field>
              <FieldLabel htmlFor="vn-pp" className="text-base">{tv("perPerson")}</FieldLabel>
              <MoneyField id="vn-pp" value={perPerson} onChange={setPerPerson} />
            </Field>
            <Field>
              <FieldLabel htmlFor="vn-park" className="text-base">{tv("parking")}</FieldLabel>
              <Input id="vn-park" inputMode="numeric" value={parking} onChange={(e) => setParking(digits(e.target.value))} className="h-12 sm:w-56" />
            </Field>
            {setVenue.isError && <p role="alert" className="font-semibold text-destructive">{errorText(setVenue.error)}</p>}
            {saved && !setVenue.isPending && <p role="status" className="font-semibold text-success">{t("saved")}</p>}
            <Button type="submit" size="lg" disabled={setVenue.isPending}>{t("save")}</Button>
          </FieldGroup>
        </form>
      </Panel>

      <Panel
        title={tv("halls")}
        action={
          <Button onClick={() => setSheet({ open: true, hall: null })}>
            <Plus aria-hidden />
            {tv("hallAdd")}
          </Button>
        }
      >
        <p className="px-5 pb-2 text-muted-foreground">{tv("hallsHint")}</p>
        {vendor.halls.length === 0 ? (
          <p className="px-5 pb-5">{tv("empty")}</p>
        ) : (
          <ul className="divide-y">
            {vendor.halls.map((h) => (
              <li key={h.id} className="flex items-center gap-2 px-5 py-3">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{h.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {[h.capacityMax && (h.capacityMin ? `${h.capacityMin}–${h.capacityMax}` : `≤ ${h.capacityMax}`), h.pricePerPerson && formatSom(h.pricePerPerson, locale)].filter(Boolean).join(" · ")}
                  </p>
                </div>
                <Button size="icon" variant="ghost" aria-label={`${tv("hallEdit")}: ${h.name}`} onClick={() => setSheet({ open: true, hall: h })}><Pencil aria-hidden /></Button>
                <Button size="icon" variant="ghost" aria-label={`${tv("hallDelete")}: ${h.name}`} disabled={remove.isPending} onClick={() => remove.mutate(h.id)}><Trash2 aria-hidden /></Button>
              </li>
            ))}
          </ul>
        )}
        {remove.isError && <p role="alert" className="px-5 pb-4 font-semibold text-destructive">{errorText(remove.error)}</p>}
      </Panel>

      <ResponsiveSheet open={sheet.open} onOpenChange={(open) => setSheet((p) => ({ ...p, open }))} title={tv(sheet.hall ? "hallEdit" : "hallAdd")} description={tv("hallsHint")}>
        {sheet.open && <HallForm key={sheet.hall?.id ?? "new"} hall={sheet.hall} close={() => setSheet((p) => ({ ...p, open: false }))} />}
      </ResponsiveSheet>
    </div>
  );
}

function HallForm({ hall, close }: { hall: Schemas["HallOut"] | null; close: () => void }) {
  const t = useTranslations("biz");
  const tv = useTranslations("biz.v");
  const errorText = useErrorText();
  const save = useSaveHall();
  const [name, setName] = useState(hall?.name ?? "");
  const [min, setMin] = useState(hall?.capacityMin?.toString() ?? "");
  const [max, setMax] = useState(hall?.capacityMax?.toString() ?? "");
  const [price, setPrice] = useState<number | null>(hall?.pricePerPerson ?? null);
  const [errors, setErrors] = useState<{ name?: boolean; range?: boolean }>({});
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const next = { name: !name.trim(), range: Boolean(min && max && Number(min) > Number(max)) };
        if (next.name || next.range) {
          setErrors(next);
          return;
        }
        save.mutate({ id: hall?.id, body: { name: name.trim(), capacityMin: min ? Number(min) : null, capacityMax: max ? Number(max) : null, pricePerPerson: price } }, { onSuccess: close });
      }}
    >
      <FieldGroup className="gap-4">
        <Field data-invalid={errors.name || undefined}>
          <FieldLabel htmlFor="hl-name" className="text-base">{tv("hallName")}</FieldLabel>
          <Input id="hl-name" value={name} maxLength={100} aria-invalid={errors.name} onChange={(e) => { setName(e.target.value); setErrors((p) => ({ ...p, name: false })); }} className="h-12" />
          {errors.name && <p className="text-sm font-semibold text-destructive">{tv("needHall")}</p>}
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field><FieldLabel htmlFor="hl-min">{tv("capMin")}</FieldLabel><Input id="hl-min" inputMode="numeric" value={min} onChange={(e) => setMin(digits(e.target.value))} className="h-12" /></Field>
          <Field><FieldLabel htmlFor="hl-max">{tv("capMax")}</FieldLabel><Input id="hl-max" inputMode="numeric" value={max} onChange={(e) => setMax(digits(e.target.value))} className="h-12" /></Field>
        </div>
        {errors.range && <p className="-mt-2 text-sm font-semibold text-destructive">{tv("capRange")}</p>}
        <Field><FieldLabel htmlFor="hl-price" className="text-base">{tv("hallPrice")}</FieldLabel><MoneyField id="hl-price" value={price} onChange={setPrice} /></Field>
        {save.isError && <p role="alert" className="font-semibold text-destructive">{errorText(save.error)}</p>}
        <Button type="submit" size="lg" disabled={save.isPending}>{t("save")}</Button>
      </FieldGroup>
    </form>
  );
}
