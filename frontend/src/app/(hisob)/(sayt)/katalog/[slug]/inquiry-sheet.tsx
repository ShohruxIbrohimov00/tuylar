"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { Send } from "lucide-react";
import { PhoneField } from "@/components/app/phone-field";
import { ResponsiveSheet } from "@/components/app/responsive-sheet";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useMe } from "@/lib/api/hooks";
import { useCreateInquiry } from "@/lib/api/market";
import { useErrorText } from "@/lib/use-error-text";

const CHANNELS = ["phone", "telegram", "whatsapp"] as const;

export function InquirySheet({ slug, vendorName }: { slug: string; vendorName: string }) {
  const t = useTranslations("vendor");
  const [open, setOpen] = useState(false);
  return (
    <ResponsiveSheet
      open={open}
      onOpenChange={setOpen}
      title={t("inquiryTitle")}
      description={`${vendorName}. ${t("inquiryText")}`}
      trigger={
        <Button size="lg" className="w-full">
          <Send aria-hidden />
          {t("inquiry")}
        </Button>
      }
    >
      {open && <InquiryForm slug={slug} />}
    </ResponsiveSheet>
  );
}

function InquiryForm({ slug }: { slug: string }) {
  const t = useTranslations("vendor");
  const errorText = useErrorText();
  const me = useMe();
  const create = useCreateInquiry(slug);
  const [name, setName] = useState(me.data?.name ?? "");
  const [phone, setPhone] = useState(me.data?.phone ? me.data.phone.replace(/\D/g, "").slice(-9) : "");
  const [date, setDate] = useState("");
  const [guests, setGuests] = useState("");
  const [message, setMessage] = useState("");
  const [channel, setChannel] = useState<(typeof CHANNELS)[number]>("phone");
  const [errors, setErrors] = useState<{ name?: boolean; phone?: boolean }>({});

  if (create.isSuccess) {
    return (
      <div role="status" className="space-y-4 text-center">
        <p className="rounded-2xl bg-success-soft px-4 py-4 text-lg font-semibold text-success">{t("inqSent")}</p>
        <Button variant="secondary" onClick={() => create.reset()}>
          {t("inqAnother")}
        </Button>
      </div>
    );
  }

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const next = { name: name.trim().length < 2, phone: phone.length !== 9 };
        if (next.name || next.phone) {
          setErrors(next);
          return;
        }
        create.mutate({
          name: name.trim(),
          phone: `+998${phone}`,
          eventDate: date || null,
          guestCount: guests ? Number(guests) : null,
          message: message.trim() || null,
          contactChannel: channel,
        });
      }}
    >
      <FieldGroup className="gap-4">
        <Field data-invalid={errors.name || undefined}>
          <FieldLabel htmlFor="iq-name" className="text-base">
            {t("inqName")}
          </FieldLabel>
          <Input id="iq-name" value={name} maxLength={100} aria-invalid={errors.name} onChange={(e) => { setName(e.target.value); setErrors((p) => ({ ...p, name: false })); }} className="h-12" />
          {errors.name && <p className="text-sm font-semibold text-destructive">{t("inqNeedName")}</p>}
        </Field>
        <Field data-invalid={errors.phone || undefined}>
          <FieldLabel htmlFor="iq-phone" className="text-base">
            {t("inqPhone")}
          </FieldLabel>
          <PhoneField id="iq-phone" value={phone} onChange={(v) => { setPhone(v); setErrors((p) => ({ ...p, phone: false })); }} />
          {errors.phone && <p className="text-sm font-semibold text-destructive">{t("inqNeedPhone")}</p>}
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field>
            <FieldLabel htmlFor="iq-date">{t("inqDate")}</FieldLabel>
            <Input id="iq-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="h-12" />
          </Field>
          <Field>
            <FieldLabel htmlFor="iq-guests">{t("inqGuests")}</FieldLabel>
            <Input id="iq-guests" inputMode="numeric" value={guests} placeholder="200" onChange={(e) => setGuests(e.target.value.replace(/\D/g, "").slice(0, 5))} className="h-12" />
          </Field>
        </div>
        <Field>
          <FieldLabel htmlFor="iq-channel">{t("inqChannel")}</FieldLabel>
          <Select value={channel} onValueChange={(v) => setChannel(v as (typeof CHANNELS)[number])}>
            <SelectTrigger id="iq-channel" className="h-12! w-full rounded-full bg-card px-4 text-base">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CHANNELS.map((c) => (
                <SelectItem key={c} value={c}>
                  {t(`channel.${c}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field>
          <FieldLabel htmlFor="iq-message" className="text-base">
            {t("inqMessage")}
          </FieldLabel>
          <textarea
            id="iq-message"
            rows={3}
            maxLength={2000}
            value={message}
            placeholder={t("inqMessagePh")}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full rounded-3xl border border-input bg-background px-4 py-3 text-base outline-none focus-visible:ring-4 focus-visible:ring-ring/30"
          />
        </Field>
        {create.isError && (
          <p role="alert" className="font-semibold text-destructive">
            {errorText(create.error)}
          </p>
        )}
        <Button type="submit" size="lg" className="w-full" disabled={create.isPending}>
          {create.isPending ? t("inqSending") : t("inqSend")}
        </Button>
      </FieldGroup>
    </form>
  );
}
