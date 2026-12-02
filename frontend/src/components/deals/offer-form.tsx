"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { MoneyField } from "@/components/app/money-field";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Schemas } from "@/lib/api/client";
import { useMakeOffer, type Thread } from "@/lib/api/deals";
import { formatSom } from "@/lib/format";
import { SLOTS, type Slot } from "@/lib/slots";
import { useErrorText } from "@/lib/use-error-text";
import type { Locale } from "@/i18n/config";

const NONE = "none";
const AREA = "w-full rounded-3xl border border-input bg-background px-4 py-3 text-base outline-none focus-visible:ring-4 focus-visible:ring-ring/30";
const PER_HEAD = ["person", "portion"];
const iso = (d: Date) => d.toISOString().slice(0, 10);

/**
 * Taklif: aniq sana, kun qismi va boshlanish vaqti, xizmat (paket/mahsulot/mashina), miqdor, umumiy narx,
 * oldindan to'lov, shartlar va amal qilish muddati. Xizmat tanlansa narx × miqdor o'zi hisoblanadi (tuzatish mumkin).
 */
export function OfferForm({ thread, base, close }: { thread: Thread; base?: Schemas["OfferOut"] | null; close: () => void }) {
  const t = useTranslations("deal.form");
  const ts = useTranslations("slots");
  const tu = useTranslations("vendor.unit");
  const tc = useTranslations("common");
  const locale = useLocale() as Locale;
  const errorText = useErrorText();
  const make = useMakeOffer(thread.id);
  const services = thread.services;
  const pickName = (n: { uz: string; ru: string }) => (locale === "ru" ? n.ru : n.uz);

  const today = iso(new Date());
  const initialService = base?.serviceId ?? thread.serviceId ?? null;
  const [serviceId, setServiceId] = useState<string>(initialService ?? NONE);
  const [title, setTitle] = useState(base?.title ?? (initialService ? pickName(services.find((s) => s.id === initialService)?.name ?? { uz: "", ru: "" }) : ""));
  const [date, setDate] = useState(base?.eventDate ?? thread.eventDate ?? thread.wedding?.eventDate ?? "");
  const [slot, setSlot] = useState<Slot | typeof NONE>(base?.slot ?? thread.slot ?? NONE);
  const [time, setTime] = useState(base?.startTime?.slice(0, 5) ?? "");
  const [qty, setQty] = useState(base?.quantity ? String(base.quantity) : "");
  const [total, setTotal] = useState<number | null>(base?.priceTotal ?? null);
  const [prepay, setPrepay] = useState<number | null>(base?.prepayment ?? null);
  const [terms, setTerms] = useState(base?.terms ?? "");
  // Standart: 3 kun amal qiladi (lazy init — render paytida vaqt olinmaydi)
  const [validUntil, setValidUntil] = useState(() => base?.validUntil ?? iso(new Date(Date.now() + 3 * 86400000)));
  const [errors, setErrors] = useState<Record<string, boolean>>({});

  const service = services.find((s) => s.id === serviceId);
  const quantity = Number(qty) || 0;
  const calc = service?.price ? service.price * (service.priceUnit === "event" ? 1 : quantity || 1) : null;

  function chooseService(id: string) {
    setServiceId(id);
    const s = services.find((x) => x.id === id);
    if (!s) return;
    setTitle(pickName(s.name));
    const q = s.priceUnit === "event" ? null : PER_HEAD.includes(s.priceUnit) && thread.guestCount ? thread.guestCount : (s.minQuantity ?? 1);
    setQty(q ? String(q) : "");
    if (s.price) setTotal(s.price * (q ?? 1));
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const errs = {
      title: !title.trim(),
      date: !date || date < today,
      total: total === null,
      prepay: prepay !== null && total !== null && prepay > total,
    };
    setErrors(errs);
    if (Object.values(errs).some(Boolean) || total === null) return;
    make.mutate(
      {
        title: title.trim(),
        eventDate: date,
        slot: slot === NONE ? null : slot,
        startTime: time || null,
        serviceId: serviceId === NONE ? null : serviceId,
        quantity: qty ? Number(qty) : null,
        priceTotal: total,
        prepayment: prepay,
        terms: terms.trim() || null,
        validUntil: validUntil || null,
        details: {},
      },
      { onSuccess: close },
    );
  }

  return (
    <form noValidate onSubmit={submit}>
      <FieldGroup className="gap-4">
        <p className="text-muted-foreground">{t(thread.myRole === "vendor" ? "hintVendor" : "hintClient")}</p>
        {services.length > 0 && (
          <Field>
            <FieldLabel htmlFor="of-service" className="text-base">{t("service")}</FieldLabel>
            <Select value={serviceId} onValueChange={chooseService}>
              <SelectTrigger id="of-service" className="h-12! w-full rounded-full bg-background px-4 text-base">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NONE}>{t("noService")}</SelectItem>
                {services.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {pickName(s.name)}
                    {s.price ? ` — ${formatSom(s.price, locale)} ${tu(s.priceUnit)}` : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        )}
        <Field data-invalid={errors.title || undefined}>
          <FieldLabel htmlFor="of-title" className="text-base">{t("title")}</FieldLabel>
          <Input id="of-title" value={title} maxLength={200} onChange={(e) => setTitle(e.target.value)} className="h-12" />
          {errors.title && <p className="text-sm font-semibold text-destructive">{t("needTitle")}</p>}
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field data-invalid={errors.date || undefined}>
            <FieldLabel htmlFor="of-date" className="text-base">{t("date")}</FieldLabel>
            <Input id="of-date" type="date" min={today} value={date} onChange={(e) => setDate(e.target.value)} className="h-12" />
            {errors.date && <p className="text-sm font-semibold text-destructive">{t("needDate")}</p>}
          </Field>
          <Field>
            <FieldLabel htmlFor="of-time" className="text-base">{t("time")}</FieldLabel>
            <Input id="of-time" type="time" value={time} onChange={(e) => setTime(e.target.value)} className="h-12" />
          </Field>
        </div>
        <fieldset className="space-y-2">
          <legend className="text-base font-medium">{t("slot")}</legend>
          <div className="flex flex-wrap gap-2">
            {([NONE, ...SLOTS] as const).map((s) => (
              <Button key={s} type="button" size="sm" variant={slot === s ? "default" : "secondary"} aria-pressed={slot === s} onClick={() => setSlot(s)}>
                {s === NONE ? t("anySlot") : ts(`${s}Long`)}
              </Button>
            ))}
          </div>
          <p className="text-sm text-muted-foreground">{t("slotHint")}</p>
        </fieldset>
        {(!service || service.priceUnit !== "event") && (
          <Field>
            <FieldLabel htmlFor="of-qty" className="text-base">
              {service ? t("qtyUnit", { unit: tu(service.priceUnit) }) : t("qty")}
            </FieldLabel>
            <Input
              id="of-qty"
              inputMode="numeric"
              value={qty}
              onChange={(e) => {
                const v = e.target.value.replace(/\D/g, "").slice(0, 6);
                setQty(v);
                if (service?.price && v) setTotal(service.price * Number(v));
              }}
              className="h-12 max-w-48"
            />
          </Field>
        )}
        <Field data-invalid={errors.total || undefined}>
          <FieldLabel htmlFor="of-total" className="text-base">{t("total")}</FieldLabel>
          <MoneyField id="of-total" value={total} onChange={setTotal} />
          {calc !== null && calc !== total && (
            <Button type="button" variant="link" className="h-auto justify-start p-0" onClick={() => setTotal(calc)}>
              {t("useCalc", { amount: formatSom(calc, locale) })}
            </Button>
          )}
          {errors.total && <p className="text-sm font-semibold text-destructive">{t("needTotal")}</p>}
        </Field>
        <Field data-invalid={errors.prepay || undefined}>
          <FieldLabel htmlFor="of-prepay" className="text-base">{t("prepayment")}</FieldLabel>
          <MoneyField id="of-prepay" value={prepay} onChange={setPrepay} placeholder={t("noPrepay")} />
          {errors.prepay && <p className="text-sm font-semibold text-destructive">{t("prepayTooBig")}</p>}
        </Field>
        <Field>
          <FieldLabel htmlFor="of-terms" className="text-base">{t("terms")}</FieldLabel>
          <textarea id="of-terms" rows={3} maxLength={2000} value={terms} placeholder={t("termsPlaceholder")} onChange={(e) => setTerms(e.target.value)} className={AREA} />
        </Field>
        <Field>
          <FieldLabel htmlFor="of-valid" className="text-base">{t("validUntil")}</FieldLabel>
          <Input id="of-valid" type="date" min={today} value={validUntil} onChange={(e) => setValidUntil(e.target.value)} className="h-12 max-w-56" />
          <p className="text-sm text-muted-foreground">{t("validHint")}</p>
        </Field>
        {make.isError && <p role="alert" className="font-semibold text-destructive">{errorText(make.error)}</p>}
        <Button type="submit" size="lg" disabled={make.isPending}>
          {make.isPending ? tc("saving") : t("send")}
        </Button>
      </FieldGroup>
    </form>
  );
}
