"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { Copy, Minus, Plus, RefreshCw, Send, Trash2 } from "lucide-react";
import { PhoneField } from "@/components/app/phone-field";
import { ResponsiveSheet } from "@/components/app/responsive-sheet";
import { RsvpBadge, type RsvpState } from "@/components/app/rsvp-badge";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Schemas } from "@/lib/api/client";
import {
  useDeleteGuest,
  useInviteLink,
  useMarkSent,
  useRegenerateLink,
  useSaveGuest,
  useSetRsvp,
} from "@/lib/api/guests";
import { formatDate } from "@/lib/format";
import { useErrorText } from "@/lib/use-error-text";
import type { Locale } from "@/i18n/config";

type Guest = Schemas["GuestOut"];
type Group = Schemas["GroupOut"];
const NONE = "none";
const SIDES = ["bride", "groom", "both"] as const;

export function GuestSheet({
  weddingId,
  guest,
  groups,
  defaultGroupId,
  readOnly,
  open,
  onOpenChange,
}: {
  weddingId: string;
  guest: Guest | null;
  groups: Group[];
  defaultGroupId: string | null;
  readOnly: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations("guests");
  return (
    <ResponsiveSheet
      open={open}
      onOpenChange={onOpenChange}
      title={t(guest ? "editTitle" : "newTitle")}
      description={t(guest ? "editText" : "newText")}
    >
      {open && (
        <div className="space-y-6">
          <GuestForm
            key={guest?.id ?? "new"}
            weddingId={weddingId}
            guest={guest}
            groups={groups}
            defaultGroupId={defaultGroupId}
            readOnly={readOnly}
            close={() => onOpenChange(false)}
          />
          {guest && <RsvpSection key={`r-${guest.id}`} weddingId={weddingId} guest={guest} readOnly={readOnly} />}
          {guest && <LinkSection key={`l-${guest.id}`} weddingId={weddingId} guest={guest} readOnly={readOnly} />}
          {guest && !readOnly && (
            <DeleteSection weddingId={weddingId} guest={guest} close={() => onOpenChange(false)} />
          )}
        </div>
      )}
    </ResponsiveSheet>
  );
}

function GuestForm({
  weddingId,
  guest,
  groups,
  defaultGroupId,
  readOnly,
  close,
}: {
  weddingId: string;
  guest: Guest | null;
  groups: Group[];
  defaultGroupId: string | null;
  readOnly: boolean;
  close: () => void;
}) {
  const t = useTranslations("guests");
  const tc = useTranslations("common");
  const errorText = useErrorText();
  const save = useSaveGuest(weddingId);
  const [fullName, setFullName] = useState(guest?.fullName ?? "");
  const [phone, setPhone] = useState(guest?.phone ? guest.phone.replace(/\D/g, "").slice(-9) : "");
  const [groupId, setGroupId] = useState(guest?.groupId ?? defaultGroupId ?? NONE);
  const [side, setSide] = useState<string>(guest?.side ?? NONE);
  const [people, setPeople] = useState(guest?.maxPartySize ?? 1);
  const [note, setNote] = useState(guest?.note ?? "");
  const [errors, setErrors] = useState<{ name?: boolean; phone?: boolean }>({});

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const next = { name: !fullName.trim(), phone: phone.length > 0 && phone.length !== 9 };
    if (next.name || next.phone) {
      setErrors(next);
      return;
    }
    save.mutate(
      {
        id: guest?.id,
        body: {
          fullName: fullName.trim(),
          phone: phone ? `+998${phone}` : null,
          groupId: groupId === NONE ? null : groupId,
          side: side === NONE ? null : (side as (typeof SIDES)[number]),
          maxPartySize: people,
          note: note.trim() || null,
        },
      },
      { onSuccess: close },
    );
  }

  return (
    <form onSubmit={submit} noValidate>
      <fieldset disabled={readOnly} className="contents">
        <FieldGroup className="gap-4">
          <Field data-invalid={errors.name || undefined}>
            <FieldLabel htmlFor="g-name" className="text-base">
              {t("fullName")}
            </FieldLabel>
            <Input
              id="g-name"
              value={fullName}
              maxLength={200}
              placeholder={t("fullNamePh")}
              aria-invalid={errors.name}
              onChange={(e) => {
                setFullName(e.target.value);
                setErrors((p) => ({ ...p, name: false }));
              }}
              className="h-12"
            />
            {errors.name && <p className="text-sm font-semibold text-destructive">{t("needName")}</p>}
          </Field>
          <Field data-invalid={errors.phone || undefined}>
            <FieldLabel htmlFor="g-phone" className="text-base">
              {t("phone")}
            </FieldLabel>
            <PhoneField
              id="g-phone"
              value={phone}
              onChange={(v) => {
                setPhone(v);
                setErrors((p) => ({ ...p, phone: false }));
              }}
            />
            {errors.phone && <p className="text-sm font-semibold text-destructive">{t("phoneInvalid")}</p>}
          </Field>
          <div role="group" aria-labelledby="g-people-label" className="flex items-center justify-between gap-3">
            <p id="g-people-label" className="font-semibold">
              {t("partySize")}
            </p>
            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label={t("decrease")}
                disabled={people <= 1}
                onClick={() => setPeople(people - 1)}
              >
                <Minus aria-hidden />
              </Button>
              <output className="w-10 text-center text-2xl font-bold tabular-nums">{people}</output>
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label={t("increase")}
                disabled={people >= 20}
                onClick={() => setPeople(people + 1)}
              >
                <Plus aria-hidden />
              </Button>
            </div>
          </div>
          <Field>
            <FieldLabel htmlFor="g-group" className="text-base">
              {t("group")}
            </FieldLabel>
            <Select value={groupId} onValueChange={setGroupId}>
              <SelectTrigger id="g-group" className="h-12! rounded-full bg-card px-4 text-base w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NONE}>{t("groupNone")}</SelectItem>
                {groups.map((g) => (
                  <SelectItem key={g.id} value={g.id}>
                    {g.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field>
            <FieldLabel htmlFor="g-side" className="text-base">
              {t("side")}
            </FieldLabel>
            <Select value={side} onValueChange={setSide}>
              <SelectTrigger id="g-side" className="h-12! rounded-full bg-card px-4 text-base w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NONE}>{t("sideNone")}</SelectItem>
                {SIDES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {t(`sides.${s}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field>
            <FieldLabel htmlFor="g-note" className="text-base">
              {t("note")}
            </FieldLabel>
            <Input id="g-note" value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} className="h-12" />
          </Field>
          {save.isError && (
            <p role="alert" className="font-semibold text-destructive">
              {errorText(save.error)}
            </p>
          )}
          {!readOnly && (
            <Button type="submit" size="lg" className="w-full" disabled={save.isPending}>
              {tc(save.isPending ? "saving" : "save")}
            </Button>
          )}
        </FieldGroup>
      </fieldset>
    </form>
  );
}

function RsvpSection({ weddingId, guest, readOnly }: { weddingId: string; guest: Guest; readOnly: boolean }) {
  const t = useTranslations("guests");
  const tr = useTranslations("rsvp");
  const errorText = useErrorText();
  const setRsvp = useSetRsvp(weddingId);
  const current = guest.rsvp;
  const [status, setStatus] = useState<Exclude<RsvpState, "none">>(current?.status ?? "attending");
  const [people, setPeople] = useState(current?.partySize || guest.maxPartySize);
  const [diet, setDiet] = useState(current?.dietaryNote ?? "");

  return (
    <section aria-labelledby="rsvp-title" className="space-y-3 border-t pt-4">
      <h3 id="rsvp-title" className="text-xl font-semibold">
        {t("rsvpTitle")}
      </h3>
      <div className="flex flex-wrap items-center gap-2">
        <RsvpBadge state={current?.status ?? "none"} people={current?.partySize} />
        {current && <span className="text-sm text-muted-foreground">{t(`rsvpSource.${current.source}`)}</span>}
      </div>
      {current?.message && <p className="rounded-2xl bg-secondary/60 px-4 py-3">{t("rsvpMessage", { text: current.message })}</p>}
      {!readOnly && (
        <>
          <p className="text-sm text-muted-foreground">{t("rsvpHint")}</p>
          <div role="group" aria-label={t("rsvpTitle")} className="flex flex-wrap gap-2">
            {(["attending", "maybe", "declined"] as const).map((s) => (
              <Button
                key={s}
                type="button"
                size="sm"
                variant={status === s ? "default" : "secondary"}
                aria-pressed={status === s}
                onClick={() => setStatus(s)}
              >
                {tr(s)}
              </Button>
            ))}
          </div>
          {status !== "declined" && (
            <Field>
              <FieldLabel htmlFor="rsvp-people">{t("rsvpPeople")}</FieldLabel>
              <Select value={String(people)} onValueChange={(v) => setPeople(Number(v))}>
                <SelectTrigger id="rsvp-people" className="h-12! rounded-full bg-card px-4 text-base w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Array.from({ length: guest.maxPartySize }, (_, i) => i + 1).map((n) => (
                    <SelectItem key={n} value={String(n)}>
                      {n}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          )}
          <Field>
            <FieldLabel htmlFor="rsvp-diet">{t("rsvpDiet")}</FieldLabel>
            <Input id="rsvp-diet" value={diet} maxLength={300} onChange={(e) => setDiet(e.target.value)} className="h-12" />
          </Field>
          {setRsvp.isError && (
            <p role="alert" className="font-semibold text-destructive">
              {errorText(setRsvp.error)}
            </p>
          )}
          <div className="flex flex-col gap-2">
            <Button
              type="button"
              variant="secondary"
              size="lg"
              disabled={setRsvp.isPending}
              onClick={() =>
                setRsvp.mutate({
                  id: guest.id,
                  body: { status, partySize: status === "declined" ? 0 : people, dietaryNote: diet.trim() || null },
                })
              }
            >
              {t("rsvpSet")}
            </Button>
            {current && (
              <Button
                type="button"
                variant="ghost"
                disabled={setRsvp.isPending}
                onClick={() => setRsvp.mutate({ id: guest.id, body: null })}
              >
                {t("rsvpClear")}
              </Button>
            )}
          </div>
        </>
      )}
    </section>
  );
}

function LinkSection({ weddingId, guest, readOnly }: { weddingId: string; guest: Guest; readOnly: boolean }) {
  const t = useTranslations("guests");
  const locale = useLocale() as Locale;
  const errorText = useErrorText();
  const link = useInviteLink(weddingId, guest.id);
  const markSent = useMarkSent(weddingId);
  const regenerate = useRegenerateLink(weddingId);
  const [copied, setCopied] = useState(false);
  const [confirm, setConfirm] = useState(false);

  async function copy(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Brauzer ruxsat bermasa, havola maydonda koʻrinib turadi: qoʻlda nusxa olinadi
    }
  }

  return (
    <section aria-labelledby="link-title" className="space-y-3 border-t pt-4">
      <h3 id="link-title" className="text-xl font-semibold">
        {t("linkTitle")}
      </h3>
      <p className="text-sm text-muted-foreground">
        {t(`status.${guest.inviteStatus}`)}
        {guest.sentAt && ` · ${t("sentAt")}: ${formatDate(guest.sentAt.slice(0, 10), locale)}`}
      </p>
      {link.isError && (
        <p role="alert" className="font-semibold text-destructive">
          {errorText(link.error)}
        </p>
      )}
      {link.data && /\/i\/-(\?|$)/.test(link.data.url) && (
        // Taklifnoma yaratilmagan: backend "/i/-?g=..." beradi, bu havola ishlamaydi
        <div className="space-y-2 rounded-2xl bg-warning-soft px-4 py-3">
          <p className="font-semibold text-warning">{t("noInvitation")}</p>
          <Button asChild variant="secondary" size="sm">
            <Link href={`/toylar/${weddingId}/taklifnoma`}>{t("noInvitationGo")}</Link>
          </Button>
        </div>
      )}
      {link.data && !/\/i\/-(\?|$)/.test(link.data.url) && (
        <>
          {!link.data.invitationPublished && (
            <p className="rounded-2xl bg-warning-soft px-4 py-3 font-semibold text-warning">{t("linkNotPublished")}</p>
          )}
          <p className="text-sm text-muted-foreground">{t("linkHint")}</p>
          <Input readOnly value={link.data.url} aria-label={t("linkTitle")} onFocus={(e) => e.currentTarget.select()} className="h-12" />
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="secondary" onClick={() => copy(link.data.url)}>
              <Copy aria-hidden />
              {copied ? t("copied") : t("copy")}
            </Button>
            {!readOnly && (
              <Button
                type="button"
                variant="secondary"
                disabled={markSent.isPending}
                onClick={() => markSent.mutate(guest.id)}
              >
                <Send aria-hidden />
                {t("markSent")}
              </Button>
            )}
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element -- data URL, optimizatsiya kerak emas */}
          <img src={link.data.qrCode} alt={t("qrAlt")} className="size-40 rounded-2xl bg-white p-2" />
        </>
      )}
      {markSent.isError && (
        <p role="alert" className="font-semibold text-destructive">
          {errorText(markSent.error)}
        </p>
      )}
      {!readOnly && (
        <div className="space-y-2">
          {confirm ? (
            <>
              <p className="text-sm text-muted-foreground">{t("regenerateWarn")}</p>
              <Button
                type="button"
                variant="destructive"
                disabled={regenerate.isPending}
                onClick={() => regenerate.mutate(guest.id, { onSuccess: () => setConfirm(false) })}
              >
                {t("regenerate")}
              </Button>
            </>
          ) : (
            <Button type="button" variant="ghost" onClick={() => setConfirm(true)}>
              <RefreshCw aria-hidden />
              {t("regenerate")}
            </Button>
          )}
          {regenerate.isError && (
            <p role="alert" className="font-semibold text-destructive">
              {errorText(regenerate.error)}
            </p>
          )}
        </div>
      )}
    </section>
  );
}

function DeleteSection({ weddingId, guest, close }: { weddingId: string; guest: Guest; close: () => void }) {
  const t = useTranslations("guests");
  const errorText = useErrorText();
  const remove = useDeleteGuest(weddingId);
  const [confirm, setConfirm] = useState(false);
  return (
    <div className="space-y-2 border-t pt-4">
      {confirm ? (
        <>
          <p className="text-sm text-muted-foreground">{t("deleteWarn")}</p>
          {remove.isError && (
            <p role="alert" className="font-semibold text-destructive">
              {errorText(remove.error)}
            </p>
          )}
          <Button
            variant="destructive"
            size="lg"
            className="w-full"
            disabled={remove.isPending}
            onClick={() => remove.mutate(guest.id, { onSuccess: close })}
          >
            {t("confirmDelete")}
          </Button>
        </>
      ) : (
        <Button variant="ghost" size="lg" className="w-full text-destructive" onClick={() => setConfirm(true)}>
          <Trash2 aria-hidden />
          {t("delete")}
        </Button>
      )}
    </div>
  );
}
