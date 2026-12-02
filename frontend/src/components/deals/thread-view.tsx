"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, CalendarCheck, CalendarDays, FilePlus2, Phone, Send, Users } from "lucide-react";
import { Panel } from "@/components/app/panel";
import { ResponsiveSheet } from "@/components/app/responsive-sheet";
import { ErrorScreen, LoadingScreen } from "@/components/app/status-screen";
import { Button } from "@/components/ui/button";
import type { Schemas } from "@/lib/api/client";
import { useCancelDeal, useSendMessage, useThread, type Thread } from "@/lib/api/deals";
import { ApiError } from "@/lib/api/errors";
import { formatDate, formatDateLong, formatSom } from "@/lib/format";
import { useErrorText } from "@/lib/use-error-text";
import { cn } from "@/lib/utils";
import type { Locale } from "@/i18n/config";
import { DealStatus } from "./deal-status";
import { OfferCard } from "./offer-card";
import { OfferForm } from "./offer-form";

type Offer = Schemas["OfferOut"];
type Message = Schemas["MessageOut"];

const time = (iso: string) => new Date(iso).toLocaleTimeString("uz-UZ", { hour: "2-digit", minute: "2-digit" });

/**
 * Kelishuv sahifasi (mijoz ham, vendor ham): yozishma, takliflar va bron holati.
 * Kompyuter/planshet: chapda yozishma, o'ngda ma'lumot va amallar. Telefon: ketma-ket.
 */
export function ThreadView({ id }: { id: string }) {
  const t = useTranslations("deal");
  const ts = useTranslations("slots");
  const locale = useLocale() as Locale;
  const errorText = useErrorText();
  const thread = useThread(id);
  const [offerOpen, setOfferOpen] = useState(false);
  const [base, setBase] = useState<Offer | null>(null);

  if (thread.error instanceof ApiError && thread.error.status === 404) {
    return (
      <ErrorScreen message={t("notFound")}>
        <Button asChild size="lg" className="w-full">
          <Link href="/sorovlarim">{t("toList")}</Link>
        </Button>
      </ErrorScreen>
    );
  }
  if (!thread.data) {
    return thread.isError ? <ErrorScreen message={errorText(thread.error)} onRetry={() => thread.refetch()} /> : <LoadingScreen />;
  }
  const d = thread.data;
  const isClient = d.myRole === "client";
  const closed = d.status === "booked" || d.status === "cancelled" || d.status === "lost";
  const pending = d.offers.find((o) => o.status === "pending" && !o.isExpired);
  const openOffer = (from: Offer | null) => {
    setBase(from);
    setOfferOpen(true);
  };

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <Button asChild variant="ghost" size="sm" className="-ml-2">
          <Link href={isClient ? "/sorovlarim" : "/biznes?tab=inquiries"}>
            <ArrowLeft aria-hidden />
            {t("back")}
          </Link>
        </Button>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
        {/* O'ng panel telefonda tepada: kim bilan, holat, bron */}
        <aside className="space-y-4 lg:sticky lg:top-24 lg:order-2">
          <Panel className="space-y-4 p-5">
            <div className="flex items-start gap-3">
              {isClient && d.vendor.coverUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={d.vendor.coverUrl} alt="" className="size-14 shrink-0 rounded-2xl object-cover" />
              ) : (
                <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-primary-soft text-xl font-bold text-primary-ink">
                  {(isClient ? d.vendor.name : d.client.name).slice(0, 1).toUpperCase()}
                </span>
              )}
              <div className="min-w-0 flex-1">
                <h1 className="text-xl leading-tight font-bold">{isClient ? d.vendor.name : d.client.name}</h1>
                <p className="text-sm text-muted-foreground">
                  {isClient ? (locale === "ru" ? d.vendor.categoryName.ru : d.vendor.categoryName.uz) : t("client")}
                </p>
              </div>
            </div>
            <DealStatus status={d.status} />
            <dl className="space-y-2 text-sm">
              {d.eventDate && (
                <div className="flex items-center gap-2">
                  <CalendarDays aria-hidden className="size-4 text-muted-foreground" />
                  <dt className="sr-only">{t("date")}</dt>
                  <dd>
                    {formatDate(d.eventDate, locale)}
                    {d.slot ? ` · ${ts(d.slot)}` : ""}
                  </dd>
                </div>
              )}
              {d.guestCount && (
                <div className="flex items-center gap-2">
                  <Users aria-hidden className="size-4 text-muted-foreground" />
                  <dt className="sr-only">{t("guests")}</dt>
                  <dd>{t("guestsCount", { count: d.guestCount })}</dd>
                </div>
              )}
              {d.wedding && (
                <div>
                  <dt className="text-muted-foreground">{t("wedding")}</dt>
                  <dd className="font-semibold">
                    {isClient ? <Link href={`/toylar/${d.wedding.id}/mutaxassislar`} className="underline-offset-4 hover:underline">{d.wedding.title}</Link> : d.wedding.title}
                  </dd>
                </div>
              )}
            </dl>
            <div className="flex flex-wrap gap-2">
              <Button asChild variant="secondary" size="sm">
                <a href={`tel:${isClient ? d.vendor.phone : d.client.phone}`}>
                  <Phone aria-hidden />
                  {isClient ? d.vendor.phone : d.client.phone}
                </a>
              </Button>
              {isClient && (
                <Button asChild variant="outline" size="sm">
                  <Link href={`/katalog/${d.vendor.slug}`}>{t("profile")}</Link>
                </Button>
              )}
            </div>
          </Panel>

          {d.booking && <BookingCard thread={d} booking={d.booking} />}

          {!closed && d.canWrite && (
            <Panel className="space-y-3 p-5">
              <p className="font-semibold">{t(isClient ? "nextClient" : "nextVendor")}</p>
              <p className="text-sm text-muted-foreground">{t(isClient ? "howClient" : "howVendor")}</p>
              <Button size="lg" className="w-full" onClick={() => openOffer(pending ?? null)}>
                <FilePlus2 aria-hidden />
                {t(isClient ? "proposeClient" : "proposeVendor")}
              </Button>
              <CloseDeal id={d.id} booked={false} />
            </Panel>
          )}
        </aside>

        <section aria-label={t("chat")} className="flex min-w-0 flex-col gap-3 lg:order-1">
          <Timeline thread={d} onCounter={(o) => openOffer(o)} />
          {d.canWrite ? (
            <Composer id={d.id} />
          ) : (
            <p className="rounded-3xl bg-secondary/60 p-4 text-sm">{t("anonymous")}</p>
          )}
        </section>
      </div>

      <ResponsiveSheet
        open={offerOpen}
        onOpenChange={setOfferOpen}
        title={t(isClient ? "proposeClient" : "proposeVendor")}
        description={isClient ? d.vendor.name : d.client.name}
      >
        {offerOpen && <OfferForm key={base?.id ?? "new"} thread={d} base={base} close={() => setOfferOpen(false)} />}
      </ResponsiveSheet>
    </>
  );
}

/** Tasdiqlangan bron: sana, vaqt, narx, avans va bekor qilish */
function BookingCard({ thread, booking }: { thread: Thread; booking: Offer }) {
  const t = useTranslations("deal");
  const ts = useTranslations("slots");
  const locale = useLocale() as Locale;
  return (
    <Panel className="space-y-3 bg-success-soft p-5">
      <p className="flex items-center gap-2 text-lg font-bold">
        <CalendarCheck aria-hidden className="size-5" />
        {t("booked")}
      </p>
      <p className="font-semibold">{booking.title}</p>
      <p>
        {formatDateLong(booking.eventDate, locale)}
        {booking.slot ? `, ${ts(`${booking.slot}Long`)}` : ""}
        {booking.startTime ? `, ${booking.startTime.slice(0, 5)}` : ""}
      </p>
      <p className="text-2xl font-bold">{formatSom(booking.priceTotal, locale)}</p>
      {booking.prepayment ? <p className="text-sm">{t("prepaymentText", { amount: formatSom(booking.prepayment, locale) })}</p> : null}
      <p className="text-sm">{t(thread.myRole === "client" ? "bookedHintClient" : "bookedHintVendor")}</p>
      <CloseDeal id={thread.id} booked />
    </Panel>
  );
}

function CloseDeal({ id, booked }: { id: string; booked: boolean }) {
  const t = useTranslations("deal");
  const errorText = useErrorText();
  const cancel = useCancelDeal(id);
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  if (!open) {
    return (
      <Button variant="ghost" size="sm" className="text-destructive" onClick={() => setOpen(true)}>
        {t(booked ? "cancelBooking" : "closeDeal")}
      </Button>
    );
  }
  return (
    <div className="space-y-2 rounded-2xl bg-card p-3">
      <label htmlFor={`cancel-${id}`} className="text-sm font-medium">{t(booked ? "cancelReason" : "closeReason")}</label>
      <textarea
        id={`cancel-${id}`}
        rows={2}
        maxLength={500}
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        className="w-full rounded-2xl border border-input bg-background px-3 py-2 text-base outline-none focus-visible:ring-4 focus-visible:ring-ring/30"
      />
      {booked && <p className="text-sm text-muted-foreground">{t("cancelEffects")}</p>}
      {cancel.isError && <p role="alert" className="text-sm font-semibold text-destructive">{errorText(cancel.error)}</p>}
      <div className="flex gap-2">
        <Button size="sm" variant="destructive" disabled={cancel.isPending} onClick={() => cancel.mutate(reason, { onSuccess: () => setOpen(false) })}>
          {t(booked ? "cancelConfirm" : "closeConfirm")}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>{t("keep")}</Button>
      </div>
    </div>
  );
}

/** Yozishma tarixi: so'rov, xabarlar, takliflar va tizim hodisalari xronologik tartibda */
function Timeline({ thread, onCounter }: { thread: Thread; onCounter: (o: Offer) => void }) {
  const t = useTranslations("deal");
  const ts = useTranslations("slots");
  const locale = useLocale() as Locale;
  const end = useRef<HTMLDivElement>(null);
  const count = thread.messages.length;
  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [count]);
  const offers = new Map(thread.offers.map((o) => [o.id, o]));
  const mine = (m: Message) => m.author === thread.myRole;

  return (
    <div className="space-y-3">
      {/* Birinchi so'rov */}
      <Bubble own={thread.myRole === "client"} who={thread.client.name} at={thread.createdAt}>
        <p className="font-semibold">{t("request")}</p>
        <p className="text-sm">
          {[
            thread.eventDate && formatDate(thread.eventDate, locale),
            thread.slot && ts(thread.slot),
            thread.guestCount && t("guestsCount", { count: thread.guestCount }),
            thread.serviceId && thread.services.find((s) => s.id === thread.serviceId) &&
              (locale === "ru" ? thread.services.find((s) => s.id === thread.serviceId)!.name.ru : thread.services.find((s) => s.id === thread.serviceId)!.name.uz),
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
        {thread.message && <p className="mt-1 whitespace-pre-line">{thread.message}</p>}
      </Bubble>
      {thread.messages.map((m) => {
        if (m.author === "system") {
          const offer = m.offerId ? offers.get(m.offerId) : undefined;
          if (m.event === "offer_sent" && offer) {
            return <OfferCard key={m.id} thread={thread} offer={offer} onCounter={thread.status === "booked" ? undefined : onCounter} />;
          }
          return (
            <p key={m.id} className="mx-auto max-w-md rounded-full bg-secondary px-4 py-2 text-center text-sm">
              {t(`event.${(m.event ?? "unknown") as "closed"}`)}
              {m.text && m.event !== "offer_accepted" && m.event !== "offer_withdrawn" ? `: ${m.text}` : ""}
              <span className="ml-2 text-muted-foreground">{time(m.createdAt)}</span>
            </p>
          );
        }
        return (
          <Bubble key={m.id} own={mine(m)} who={m.author === "client" ? thread.client.name : thread.vendor.name} at={m.createdAt}>
            <p className="whitespace-pre-line">{m.text}</p>
          </Bubble>
        );
      })}
      <div ref={end} className="h-1 scroll-mb-44 md:scroll-mb-28" />
    </div>
  );
}

function Bubble({ own, who, at, children }: { own: boolean; who: string; at: string; children: React.ReactNode }) {
  return (
    <div className={cn("flex", own ? "justify-end" : "justify-start")}>
      <div className={cn("max-w-[85%] rounded-3xl px-4 py-3 shadow-soft md:max-w-[75%]", own ? "rounded-br-lg bg-primary text-white" : "rounded-bl-lg bg-card")}>
        {!own && <p className="mb-0.5 text-sm font-semibold text-primary-ink">{who}</p>}
        {children}
        <p className={cn("mt-1 text-right text-xs", own ? "text-white/80" : "text-muted-foreground")}>{time(at)}</p>
      </div>
    </div>
  );
}

function Composer({ id }: { id: string }) {
  const t = useTranslations("deal");
  const errorText = useErrorText();
  const send = useSendMessage(id);
  const [text, setText] = useState("");
  const submit = () => {
    if (!text.trim() || send.isPending) return;
    send.mutate(text.trim(), { onSuccess: () => setText("") });
  };
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="sticky bottom-24 z-10 rounded-3xl bg-card p-2 shadow-soft md:bottom-4"
    >
      <div className="flex items-end gap-2">
        <label htmlFor={`msg-${id}`} className="sr-only">{t("message")}</label>
        <textarea
          id={`msg-${id}`}
          rows={1}
          maxLength={2000}
          value={text}
          placeholder={t("messagePlaceholder")}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              submit();
            }
          }}
          className="max-h-40 min-h-12 flex-1 resize-none rounded-3xl bg-secondary/60 px-4 py-3 text-base outline-none focus-visible:ring-4 focus-visible:ring-ring/30"
        />
        <Button type="submit" size="icon" className="size-12 shrink-0" aria-label={t("send")} disabled={!text.trim() || send.isPending}>
          <Send aria-hidden />
        </Button>
      </div>
      {send.isError && <p role="alert" className="px-3 pt-1 text-sm font-semibold text-destructive">{errorText(send.error)}</p>}
    </form>
  );
}
