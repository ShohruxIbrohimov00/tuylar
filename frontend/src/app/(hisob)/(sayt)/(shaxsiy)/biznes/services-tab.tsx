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
import { AttributeFields, cleanValues } from "@/components/market/attribute-fields";
import { useDeleteService, useSaveService } from "@/lib/api/business";
import { useCategories } from "@/lib/api/market";
import { defsFor, formatAttr, type AttrDef, type AttrValues, type ProfileLayout } from "@/lib/attributes";
import type { Schemas } from "@/lib/api/client";
import { formatSom } from "@/lib/format";
import { useErrorText } from "@/lib/use-error-text";
import type { Locale } from "@/i18n/config";

type Service = Schemas["ServiceOut"];
type Unit = Service["priceUnit"];
/** Profil turiga qarab narx birliklari: mahsulot — dona/kg/porsiya, avtopark — soat, to'yxona — kishi boshiga */
const UNITS_BY_LAYOUT: Record<ProfileLayout, Unit[]> = {
  product: ["piece", "kg", "portion"],
  fleet: ["hour", "event"],
  venue: ["person", "event"],
  performer: ["event", "hour"],
  visual: ["event", "hour", "piece"],
  service: ["event", "hour", "person", "piece"],
};
const NS = { product: "biz.pr", fleet: "biz.fl", performer: "biz.pf", venue: "biz.s", visual: "biz.s", service: "biz.s" } as const;

export function ServicesTab({ vendor }: { vendor: Schemas["VendorOwnerOut"] }) {
  const categories = useCategories();
  const category = categories.data?.find((c) => c.slug === vendor.category.slug);
  const layout: ProfileLayout = category?.profileLayout ?? (vendor.category.kind === "product" ? "product" : "service");
  const serviceDefs = defsFor(category, "service");
  const t = useTranslations(NS[layout]);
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
                  {serviceDefs.length > 0 && <ServiceAttrsLine defs={serviceDefs} values={s.attributes} />}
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
        {sheet.open && <ServiceForm key={sheet.service?.id ?? "new"} layout={layout} defs={serviceDefs} service={sheet.service} close={() => setSheet((p) => ({ ...p, open: false }))} />}
      </ResponsiveSheet>
    </div>
  );
}

/** Xizmatga xos xususiyatlar qisqa satrda: "Mercedes-Benz · Oq · 4 ta" */
function ServiceAttrsLine({ defs, values }: { defs: AttrDef[]; values: Record<string, unknown> }) {
  const locale = useLocale();
  const parts = defs
    .map((d) => formatAttr(d, values?.[d.key], locale, "✓", ""))
    .filter((f): f is string | string[] => !!f && f !== "")
    .map((f) => (Array.isArray(f) ? f.join(", ") : f));
  return parts.length ? <p className="text-sm text-muted-foreground">{parts.join(" · ")}</p> : null;
}

function ServiceForm({ service, layout, defs, close }: { service: Service | null; layout: ProfileLayout; defs: AttrDef[]; close: () => void }) {
  const t = useTranslations(NS[layout]);
  const product = layout === "product";
  const UNITS = UNITS_BY_LAYOUT[layout];
  const [attrs, setAttrs] = useState<AttrValues>(service?.attributes ?? {});
  const tc = useTranslations("common");
  const tu = useTranslations("vendor.unit");
  const errorText = useErrorText();
  const save = useSaveService();
  const [nameUz, setNameUz] = useState(service?.nameUz ?? "");
  const [nameRu, setNameRu] = useState(service?.nameRu ?? "");
  const [descUz, setDescUz] = useState(service?.descriptionUz ?? "");
  const [descRu, setDescRu] = useState(service?.descriptionRu ?? "");
  const [price, setPrice] = useState<number | null>(service?.price ?? null);
  const [unit, setUnit] = useState<Unit>(service?.priceUnit ?? UNITS[0]);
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
          { id: service?.id, body: { nameUz: nameUz.trim(), nameRu: nameRu.trim() || null, descriptionUz: descUz.trim() || null, descriptionRu: descRu.trim() || null, price, priceUnit: unit, minQuantity: minQty ? Number(minQty) : null, attributes: cleanValues(attrs) as Record<string, never>, isActive: active } },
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
        {defs.length > 0 && (
          <div className="rounded-3xl bg-secondary/50 p-4">
            <AttributeFields defs={defs} values={attrs} onChange={setAttrs} idPrefix="sv-attr" />
          </div>
        )}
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
