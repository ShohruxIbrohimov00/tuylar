"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { CalendarCheck, CalendarDays, CheckCircle2, Clock, FileText, Undo2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Schemas } from "@/lib/api/client";
import { useAcceptOffer, useDeclineOffer, useWithdrawOffer, type Thread } from "@/lib/api/deals";
import { coupleName, useWeddings } from "@/lib/api/weddings";
import { formatDateLong, formatSom } from "@/lib/format";
import { useErrorText } from "@/lib/use-error-text";
import { cn } from "@/lib/utils";
import type { Locale } from "@/i18n/config";

type Offer = Schemas["OfferOut"];

const STATUS_TONE: Record<Offer["status"], string> = {
  pending: "bg-warning-soft",
  accepted: "bg-success-soft",
  declined: "bg-secondary text-muted-foreground",
  withdrawn: "bg-secondary text-muted-foreground",
  cancelled: "bg-destructive-soft text-destructive",
};

/** Taklif kartasi: shartlar va ikkinchi tomon uchun "Qabul qilish / Rad etish", muallif uchun "Qaytarib olish". */
export function OfferCard({ thread, offer, onCounter }: { thread: Thread; offer: Offer; onCounter?: (offer: Offer) => void }) {
  const t = useTranslations("deal.offer");
  const ts = useTranslations("slots");
  const tu = useTranslations("vendor.unit");
  const locale = useLocale() as Locale;
  const errorText = useErrorText();
  const accept = useAcceptOffer(thread.id);
  const decline = useDeclineOffer(thread.id);
  const withdraw = useWithdrawOffer(thread.id);
  const weddings = useWeddings();
  const [confirm, setConfirm] = useState(false);
  const [declining, setDeclining] = useState(false);
  const [reason, setReason] = useState("");

  const mine = offer.author === thread.myRole;
  const live = offer.status === "pending" && !offer.isExpired;
  const editable = (weddings.data ?? []).filter((w) => w.myRole !== "viewer");
  const needWedding = thread.myRole === "client" && !thread.wedding && editable.length > 1;
  const [weddingId, setWeddingId] = useState<string>("");
  const statusText = offer.isExpired ? t("expired") : t(`status.${offer.status}`);
  const busy = accept.isPending || decline.isPending || withdraw.isPending;

  return (
    <article className={cn("rounded-3xl border-2 bg-card p-4 shadow-soft md:p-5", live ? "border-primary" : "border-transparent")}>
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <FileText aria-hidden className="size-5 text-primary-ink" />
          <p className="font-semibold">{t(mine ? "fromMe" : thread.myRole === "client" ? "fromVendor" : "fromClient")}</p>
        </div>
        <span className={cn("rounded-full px-3 py-1 text-sm font-semibold", offer.isExpired ? STATUS_TONE.declined : STATUS_TONE[offer.status])}>
          {statusText}
        </span>
      </header>
      <h3 className="mt-2 text-xl font-bold">{offer.title}</h3>
      <dl className="mt-3 grid gap-x-6 gap-y-2 sm:grid-cols-2">
        <div className="flex items-center gap-2">
          <CalendarDays aria-hidden className="size-4 shrink-0 text-muted-foreground" />
          <dt className="sr-only">{t("date")}</dt>
          <dd>
            {formatDateLong(offer.eventDate, locale)}
            {offer.slot ? `, ${ts(`${offer.slot}Long`)}` : ""}
          </dd>
        </div>
        {offer.startTime && (
          <div className="flex items-center gap-2">
            <Clock aria-hidden className="size-4 shrink-0 text-muted-foreground" />
            <dt className="sr-only">{t("time")}</dt>
            <dd>{t("startsAt", { time: offer.startTime.slice(0, 5) })}</dd>
          </div>
        )}
        {offer.quantity && (
          <div>
            <dt className="text-sm text-muted-foreground">{t("quantity")}</dt>
            <dd className="font-semibold">
              {offer.quantity} {offer.priceUnit ? tu(offer.priceUnit) : ""}
            </dd>
          </div>
        )}
        <div>
          <dt className="text-sm text-muted-foreground">{t("total")}</dt>
          <dd className="text-2xl font-bold">{formatSom(offer.priceTotal, locale)}</dd>
        </div>
        {offer.prepayment ? (
          <div>
            <dt className="text-sm text-muted-foreground">{t("prepayment")}</dt>
            <dd className="font-semibold">{formatSom(offer.prepayment, locale)}</dd>
          </div>
        ) : null}
        {offer.validUntil && live && (
          <div>
            <dt className="text-sm text-muted-foreground">{t("validUntil")}</dt>
            <dd>{formatDateLong(offer.validUntil, locale)}</dd>
          </div>
        )}
      </dl>
      {offer.terms && <p className="mt-3 rounded-2xl bg-secondary/60 p-3 whitespace-pre-line">{offer.terms}</p>}

      {live && !mine && (
        <div className="mt-4 space-y-3">
          {!declining ? (
            <div className="flex flex-wrap gap-2">
              <Button size="lg" onClick={() => setConfirm(true)} disabled={busy}>
                <CheckCircle2 aria-hidden />
                {t("accept")}
              </Button>
              {onCounter && (
                <Button size="lg" variant="secondary" onClick={() => onCounter(offer)} disabled={busy}>
                  {t("counter")}
                </Button>
              )}
              <Button size="lg" variant="ghost" onClick={() => setDeclining(true)} disabled={busy}>
                <X aria-hidden />
                {t("decline")}
              </Button>
            </div>
          ) : (
            <div className="space-y-2">
              <label htmlFor={`dr-${offer.id}`} className="font-medium">{t("declineReason")}</label>
              <textarea
                id={`dr-${offer.id}`}
                rows={2}
                maxLength={500}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full rounded-3xl border border-input bg-background px-4 py-3 text-base outline-none focus-visible:ring-4 focus-visible:ring-ring/30"
              />
              <div className="flex gap-2">
                <Button variant="destructive" disabled={busy} onClick={() => decline.mutate({ offerId: offer.id, reason }, { onSuccess: () => setDeclining(false) })}>
                  {t("declineConfirm")}
                </Button>
                <Button variant="ghost" onClick={() => setDeclining(false)}>{t("back")}</Button>
              </div>
            </div>
          )}
        </div>
      )}
      {live && mine && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <p className="text-sm text-muted-foreground">{t("waiting")}</p>
          <Button variant="ghost" size="sm" disabled={busy} onClick={() => withdraw.mutate(offer.id)}>
            <Undo2 aria-hidden />
            {t("withdraw")}
          </Button>
        </div>
      )}
      {(accept.isError || decline.isError || withdraw.isError) && (
        <p role="alert" className="mt-3 font-semibold text-destructive">
          {errorText(accept.error ?? decline.error ?? withdraw.error)}
        </p>
      )}

      <Dialog open={confirm} onOpenChange={setConfirm}>
        <DialogContent className="rounded-3xl">
          <DialogHeader>
            <DialogTitle className="text-2xl">{t("confirmTitle")}</DialogTitle>
            <DialogDescription className="text-base">
              {offer.title} — {formatDateLong(offer.eventDate, locale)}, {formatSom(offer.priceTotal, locale)}
            </DialogDescription>
          </DialogHeader>
          <ul className="space-y-2">
            {(thread.myRole === "client" ? ["c1", "c2", "c3", "c4"] : ["v1", "v2", "v3"]).map((k) => (
              <li key={k} className="flex gap-2">
                <CalendarCheck aria-hidden className="mt-0.5 size-5 shrink-0 text-primary-ink" />
                {t(`effects.${k}` as "effects.c1")}
              </li>
            ))}
          </ul>
          {needWedding && (
            <div className="space-y-1.5">
              <label htmlFor={`aw-${offer.id}`} className="font-medium">{t("whichWedding")}</label>
              <Select value={weddingId} onValueChange={setWeddingId}>
                <SelectTrigger id={`aw-${offer.id}`} className="h-12! w-full rounded-full px-4 text-base">
                  <SelectValue placeholder={t("chooseWedding")} />
                </SelectTrigger>
                <SelectContent>
                  {editable.map((w) => (
                    <SelectItem key={w.id} value={w.id}>{coupleName(w)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          {accept.isError && <p role="alert" className="font-semibold text-destructive">{errorText(accept.error)}</p>}
          <DialogFooter className="gap-2">
            <Button variant="ghost" onClick={() => setConfirm(false)}>{t("back")}</Button>
            <Button
              size="lg"
              disabled={accept.isPending || (needWedding && !weddingId)}
              onClick={() => accept.mutate({ offerId: offer.id, weddingId: weddingId || null }, { onSuccess: () => setConfirm(false) })}
            >
              <CheckCircle2 aria-hidden />
              {t("acceptConfirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </article>
  );
}
