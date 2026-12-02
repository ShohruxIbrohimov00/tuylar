"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { MoneyField } from "@/components/app/money-field";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Schemas } from "@/lib/api/client";
import { useBudgetCategories } from "@/lib/api/budget";
import { useVendor } from "@/lib/api/market";
import { useSetVendorBudget } from "@/lib/api/wedding-vendors";
import { formatSom } from "@/lib/format";
import { useErrorText } from "@/lib/use-error-text";
import type { Locale } from "@/i18n/config";

type Item = Schemas["WeddingVendorOut"];
const NONE = "none";
const PER_HEAD = ["person", "portion"];

/**
 * Mutaxassis narxini budjetga qoʻshish. Katalogdagi mutaxassis boʻlsa, hisoblagich narx × miqdor + yetkazish
 * summasini oʻzi toʻldiradi (baribir qoʻlda tuzatish mumkin: narx telefonda kelishiladi).
 */
export function BudgetForm({ weddingId, item, guests, close }: { weddingId: string; item: Item; guests: number | null; close: () => void }) {
  const t = useTranslations("mv.budget");
  const tc = useTranslations("common");
  const tu = useTranslations("vendor.unit");
  const locale = useLocale() as Locale;
  const errorText = useErrorText();
  const save = useSetVendorBudget(weddingId);
  const categories = useBudgetCategories(weddingId);
  const vendor = useVendor(item.vendorSlug ?? "");
  const catalog = !!item.vendorSlug && !!vendor.data;
  const services = vendor.data?.services ?? [];
  const zones = vendor.data?.deliveryZones ?? [];

  const [amount, setAmount] = useState<number | null>(item.plannedAmount ?? null);
  const [categoryId, setCategoryId] = useState(NONE);
  const [serviceId, setServiceId] = useState(NONE);
  const [qty, setQty] = useState("");
  const [zoneIdx, setZoneIdx] = useState(NONE);
  const nm = (n: { uz: string; ru: string }) => (locale === "ru" ? n.ru : n.uz);

  const service = services.find((s) => s.id === serviceId);
  const zone = zoneIdx === NONE ? null : zones[Number(zoneIdx)];
  const quantity = Number(qty) || 0;
  const calc = service?.price ? service.price * (service.priceUnit === "event" ? 1 : quantity) + (zone?.price ?? 0) : null;
  const calcReady = !!service?.price && (service.priceUnit === "event" || quantity > 0);

  function pickService(id: string) {
    setServiceId(id);
    const s = services.find((x) => x.id === id);
    if (!s) return;
    // Taxminiy miqdor: kishi/porsiya — mehmon soni, boshqalar — eng kam buyurtma yoki 1
    setQty(String(PER_HEAD.includes(s.priceUnit) && guests ? guests : (s.minQuantity ?? 1)));
  }

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (amount === null) return;
        save.mutate({ id: item.id, body: { amount, categoryId: categoryId === NONE ? null : categoryId } }, { onSuccess: close });
      }}
    >
      <FieldGroup className="gap-4">
        <p className="text-muted-foreground">{t("hint")}</p>

        {catalog && services.length > 0 && (
          <section aria-label={t("calc")} className="space-y-3 rounded-2xl bg-secondary/60 p-4">
            <p className="font-semibold">{t("calc")}</p>
            <Field>
              <FieldLabel htmlFor="bg-service" className="text-sm">{t("service")}</FieldLabel>
              <Select value={serviceId} onValueChange={pickService}>
                <SelectTrigger id="bg-service" className="h-11! w-full rounded-full bg-card px-4"><SelectValue placeholder={t("pick")} /></SelectTrigger>
                <SelectContent>
                  {services.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {locale === "ru" ? s.nameRu || s.nameUz : s.nameUz}{s.price ? ` — ${formatSom(s.price, locale)} ${tu(s.priceUnit)}` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            {service && service.priceUnit !== "event" && (
              <Field>
                <FieldLabel htmlFor="bg-qty" className="text-sm">{t("qty", { unit: tu(service.priceUnit) })}</FieldLabel>
                <Input id="bg-qty" inputMode="numeric" value={qty} onChange={(e) => setQty(e.target.value.replace(/\D/g, "").slice(0, 6))} className="h-11 max-w-40" />
              </Field>
            )}
            {zones.length > 0 && (
              <Field>
                <FieldLabel htmlFor="bg-zone" className="text-sm">{t("delivery")}</FieldLabel>
                <Select value={zoneIdx} onValueChange={setZoneIdx}>
                  <SelectTrigger id="bg-zone" className="h-11! w-full rounded-full bg-card px-4"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE}>{t("noDelivery")}</SelectItem>
                    {zones.map((z, i) => (
                      <SelectItem key={i} value={String(i)}>
                        {z.district ? nm(z.district.name) : nm(z.region.name)} — {z.price != null ? formatSom(z.price, locale) : t("agree")}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            )}
            {calcReady && calc !== null && (
              <div className="flex items-center justify-between gap-3">
                <p className="text-lg font-bold">{t("total", { amount: formatSom(calc, locale) })}</p>
                <Button type="button" size="sm" variant="secondary" onClick={() => setAmount(calc)}>{t("use")}</Button>
              </div>
            )}
          </section>
        )}

        <Field>
          <FieldLabel htmlFor="bg-amount" className="text-base">{t("amount")}</FieldLabel>
          <MoneyField id="bg-amount" value={amount} onChange={setAmount} />
          <p className="text-sm text-muted-foreground">{t("amountHint")}</p>
        </Field>

        {!item.expenseId && (
          <Field>
            <FieldLabel htmlFor="bg-cat" className="text-base">{t("category")}</FieldLabel>
            <Select value={categoryId} onValueChange={setCategoryId}>
              <SelectTrigger id="bg-cat" className="h-12! w-full rounded-full bg-card px-4 text-base"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value={NONE}>{t("noCategory")}</SelectItem>
                {(categories.data ?? []).map((c) => (<SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>))}
              </SelectContent>
            </Select>
          </Field>
        )}

        {save.isError && <p role="alert" className="font-semibold text-destructive">{errorText(save.error)}</p>}
        <Button type="submit" size="lg" disabled={save.isPending || amount === null}>{tc(save.isPending ? "saving" : "save")}</Button>
      </FieldGroup>
    </form>
  );
}
