"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { MoneyField } from "@/components/app/money-field";
import { Panel } from "@/components/app/panel";
import { ResponsiveSheet } from "@/components/app/responsive-sheet";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useDeleteService, useSaveService } from "@/lib/api/business";
import type { Schemas } from "@/lib/api/client";
import { formatSom } from "@/lib/format";
import { useErrorText } from "@/lib/use-error-text";
import type { Locale } from "@/i18n/config";

type Service = Schemas["ServiceOut"];
type Unit = Service["priceUnit"];
/** Xizmat (fotograf, boshlovchi...) va mahsulot (tort, salat...) uchun alohida birliklar */
const SERVICE_UNITS: Unit[] = ["event", "hour", "person"];
const PRODUCT_UNITS: Unit[] = ["piece", "kg", "portion"];

export function ServicesTab({ vendor }: { vendor: Schemas["VendorOwnerOut"] }) {
  const product = vendor.category.kind === "product";
  const t = useTranslations(product ? "biz.pr" : "biz.s");
  const tm = useTranslations("vendor.minUnit");
  const tu = useTranslations("vendor.unit");
  const locale = useLocale() as Locale;
  const errorText = useErrorText();
  const remove = useDeleteService();
  const [sheet, setSheet] = useState<{ open: boolean; service: Service | null }>({ open: false, service: null });
  return (
    <div className="mt-3">
      <Panel
        title={t("title")}
        action={
          <Button onClick={() => setSheet({ open: true, service: null })}>
            <Plus aria-hidden />
            {t("add")}
          </Button>
        }
      >
        <p className="px-5 pb-2 text-muted-foreground">{t("hint")}</p>
        {vendor.services.length === 0 ? (
          <p className="px-5 pb-5">{t("empty")}</p>
        ) : (
          <ul className="divide-y">
            {vendor.services.map((s) => (
              <li key={s.id} className="flex items-center gap-2 px-5 py-3">
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 font-semibold">
                    {s.nameUz}
                    {!s.isActive && <Badge variant="secondary">{t("hidden")}</Badge>}
                  </p>
                  {s.price ? (
                    <p className="text-sm text-muted-foreground">
                      {formatSom(s.price, locale)} · {tu(s.priceUnit)}
                      {s.minQuantity ? ` · ${tm("min", { count: s.minQuantity, unit: tm(s.priceUnit) })}` : ""}
                    </p>
                  ) : null}
                </div>
                <Button size="icon" variant="ghost" aria-label={`${t("edit")}: ${s.nameUz}`} onClick={() => setSheet({ open: true, service: s })}><Pencil aria-hidden /></Button>
                <Button size="icon" variant="ghost" aria-label={`${t("delete")}: ${s.nameUz}`} disabled={remove.isPending} onClick={() => remove.mutate(s.id)}><Trash2 aria-hidden /></Button>
              </li>
            ))}
          </ul>
        )}
        {remove.isError && <p role="alert" className="px-5 pb-4 font-semibold text-destructive">{errorText(remove.error)}</p>}
      </Panel>
      <ResponsiveSheet open={sheet.open} onOpenChange={(open) => setSheet((p) => ({ ...p, open }))} title={t(sheet.service ? "edit" : "add")} description={t("hint")}>
        {sheet.open && <ServiceForm key={sheet.service?.id ?? "new"} product={product} service={sheet.service} close={() => setSheet((p) => ({ ...p, open: false }))} />}
      </ResponsiveSheet>
    </div>
  );
}

function ServiceForm({ service, product, close }: { service: Service | null; product: boolean; close: () => void }) {
  const t = useTranslations(product ? "biz.pr" : "biz.s");
  const UNITS = product ? PRODUCT_UNITS : SERVICE_UNITS;
  const tc = useTranslations("common");
  const tu = useTranslations("vendor.unit");
  const errorText = useErrorText();
  const save = useSaveService();
  const [nameUz, setNameUz] = useState(service?.nameUz ?? "");
  const [nameRu, setNameRu] = useState(service?.nameRu ?? "");
  const [descUz, setDescUz] = useState(service?.descriptionUz ?? "");
  const [descRu, setDescRu] = useState(service?.descriptionRu ?? "");
  const [price, setPrice] = useState<number | null>(service?.price ?? null);
  const [unit, setUnit] = useState<Unit>(service?.priceUnit ?? (product ? "piece" : "event"));
  const [minQty, setMinQty] = useState(service?.minQuantity ? String(service.minQuantity) : "");
  const [active, setActive] = useState(service?.isActive ?? true);
  const [nameError, setNameError] = useState(false);
  const area = "w-full rounded-3xl border border-input bg-background px-4 py-3 text-base outline-none focus-visible:ring-4 focus-visible:ring-ring/30";
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (!nameUz.trim()) {
          setNameError(true);
          return;
        }
        save.mutate(
          { id: service?.id, body: { nameUz: nameUz.trim(), nameRu: nameRu.trim() || null, descriptionUz: descUz.trim() || null, descriptionRu: descRu.trim() || null, price, priceUnit: unit, minQuantity: minQty ? Number(minQty) : null, isActive: active } },
          { onSuccess: close },
        );
      }}
    >
      <FieldGroup className="gap-4">
        <Field data-invalid={nameError || undefined}>
          <FieldLabel htmlFor="sv-name" className="text-base">{t("nameUz")}</FieldLabel>
          <Input id="sv-name" value={nameUz} maxLength={150} aria-invalid={nameError} onChange={(e) => { setNameUz(e.target.value); setNameError(false); }} className="h-12" />
          {nameError && <p className="text-sm font-semibold text-destructive">{t("needName")}</p>}
        </Field>
        <Field><FieldLabel htmlFor="sv-name-ru" className="text-base">{t("nameRu")}</FieldLabel><Input id="sv-name-ru" value={nameRu} maxLength={150} onChange={(e) => setNameRu(e.target.value)} className="h-12" /></Field>
        <Field><FieldLabel htmlFor="sv-desc" className="text-base">{t("descUz")}</FieldLabel><textarea id="sv-desc" rows={3} maxLength={5000} value={descUz} onChange={(e) => setDescUz(e.target.value)} className={area} /></Field>
        <Field><FieldLabel htmlFor="sv-desc-ru" className="text-base">{t("descRu")}</FieldLabel><textarea id="sv-desc-ru" rows={3} maxLength={5000} value={descRu} onChange={(e) => setDescRu(e.target.value)} className={area} /></Field>
        <Field><FieldLabel htmlFor="sv-price" className="text-base">{t("price")}</FieldLabel><MoneyField id="sv-price" value={price} onChange={setPrice} /></Field>
        <Field>
          <FieldLabel htmlFor="sv-unit" className="text-base">{t("unit")}</FieldLabel>
          <Select value={unit} onValueChange={(v) => setUnit(v as Unit)}>
            <SelectTrigger id="sv-unit" className="h-12! w-full rounded-full bg-card px-4 text-base"><SelectValue /></SelectTrigger>
            <SelectContent>{UNITS.map((u) => (<SelectItem key={u} value={u}>{tu(u)}</SelectItem>))}</SelectContent>
          </Select>
        </Field>
        {(product || unit !== "event") && (
          <Field>
            <FieldLabel htmlFor="sv-min" className="text-base">{product ? t("min") : unit === "hour" ? t("minHour") : t("minPerson")}</FieldLabel>
            <Input id="sv-min" inputMode="numeric" value={minQty} onChange={(e) => setMinQty(e.target.value.replace(/\D/g, "").slice(0, 6))} className="h-12" />
            {product && <p className="text-sm text-muted-foreground">{t("minHint")}</p>}
          </Field>
        )}
        <label className="flex items-center gap-3 text-base font-semibold">
          <Checkbox checked={active} onCheckedChange={(v) => setActive(v === true)} className="size-6" />
          {t("active")}
        </label>
        {save.isError && <p role="alert" className="font-semibold text-destructive">{errorText(save.error)}</p>}
        <Button type="submit" size="lg" disabled={save.isPending}>{tc(save.isPending ? "saving" : "save")}</Button>
      </FieldGroup>
    </form>
  );
}
