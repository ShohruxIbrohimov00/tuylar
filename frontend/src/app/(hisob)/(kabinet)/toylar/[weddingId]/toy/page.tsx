"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { CalendarDays, ChevronLeft, Clock, MapPin, MessageCircle, Pencil, Phone, UsersRound } from "lucide-react";
import { Cover } from "@/components/art/cover";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { useDaysText } from "@/components/wedding/days-text";
import { useMe, useRegions } from "@/lib/api/hooks";
import { canEdit, coupleName, useDashboard, useMembers } from "@/lib/api/weddings";
import { formatDateLong, formatDayMonthShort, formatSomShort, formatTime } from "@/lib/format";

export default function WeddingDetailPage() {
  const { weddingId } = useParams<{ weddingId: string }>();
  const base = `/toylar/${weddingId}`;
  const t = useTranslations();
  const locale = useLocale();
  const daysText = useDaysText();
  const me = useMe();
  const { data } = useDashboard(weddingId);
  const members = useMembers(weddingId);
  const regions = useRegions();

  if (!data) return null;
  const { wedding, daysLeft, guests } = data;
  const region = regions.data?.find((r) => r.id === wedding.regionId)?.name[locale];
  // Yordamchi kartasi: oʻzidan boshqa sherik yoki tashkilotchi
  const helper = members.data?.find(
    (m) => m.userId !== me.data?.id && (m.role === "organizer" || m.role === "partner"),
  );

  const unset = t("wedding.unset");
  const facts = [
    {
      icon: CalendarDays,
      label: t("wedding.date"),
      value: wedding.eventDate ? formatDayMonthShort(wedding.eventDate, locale) : unset,
    },
    { icon: Clock, label: t("wedding.time"), value: wedding.eventTime ? formatTime(wedding.eventTime) : unset },
    { icon: UsersRound, label: t("wedding.guests"), value: wedding.guestEstimate?.toString() ?? unset },
    { icon: MapPin, label: t("wedding.region"), value: region ?? unset },
  ];

  return (
    <div className="-mx-4 -mt-4 md:mx-0 md:mt-0 lg:grid lg:grid-cols-2 lg:items-start lg:gap-6">
      <div className="relative">
        <Cover className="h-[42dvh] min-h-64 md:h-96 md:rounded-3xl lg:h-152" />
        <Button
          asChild
          size="icon"
          className="absolute top-4 left-4 bg-white text-foreground shadow-soft hover:bg-white/90 md:hidden"
        >
          <Link href={base} aria-label={t("common.back")}>
            <ChevronLeft aria-hidden />
          </Link>
        </Button>
      </div>

      {/* Telefonda rasm ustiga koʻtarilib turadigan oq varaq */}
      <div className="relative -mt-8 space-y-5 rounded-t-3xl bg-card px-5 pt-6 pb-2 md:mt-5 md:rounded-3xl md:pb-6 md:shadow-soft lg:mt-0">
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-semibold break-words">{coupleName(wedding)}</h1>
            <p className="break-words text-muted-foreground">
              {[wedding.venueName, wedding.venueAddress].filter(Boolean).join(", ") || t("dashboard.noVenue")}
            </p>
          </div>
          {wedding.budgetTotal !== null && (
            <p className="shrink-0 text-right">
              <span className="block text-2xl font-bold">{formatSomShort(wedding.budgetTotal, locale)}</span>
              <span className="text-sm text-muted-foreground">{t("wedding.budget")}</span>
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-muted-foreground">
            {t("wedding.attendingCount", { count: guests.attendingPeople })}
          </span>
          <span className="font-bold text-primary-ink">{daysText(daysLeft)}</span>
        </div>

        <section aria-labelledby="facts-heading" className="space-y-3">
          <h2 id="facts-heading" className="text-xl font-semibold">
            {t("wedding.about")}
          </h2>
          {wedding.eventDate && <p className="text-muted-foreground">{formatDateLong(wedding.eventDate, locale)}</p>}
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {facts.map(({ icon: Icon, value, label }) => (
              <li key={label} className="flex min-w-0 flex-col items-center gap-1 rounded-2xl border px-1 py-3 text-center">
                <Icon aria-hidden className="size-6 text-primary" />
                <span className="max-w-full text-sm leading-tight font-bold break-words">{value}</span>
                <span className="text-xs text-muted-foreground">{label}</span>
              </li>
            ))}
          </ul>
        </section>

        {helper && (
          <div className="flex items-center gap-3 rounded-3xl bg-primary-soft p-3">
            <Avatar className="size-14">
              <AvatarFallback className="bg-white text-xl font-bold text-primary-ink">
                {(helper.name ?? "?").slice(0, 1)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <p className="leading-tight font-semibold break-words">{helper.name ?? helper.phone}</p>
              <p className="text-sm text-muted-foreground">{t(`roles.${helper.role}`)}</p>
            </div>
            <Button asChild size="icon" className="bg-white text-primary hover:bg-white/80">
              <a href={`sms:${helper.phone}`} aria-label={t("wedding.sms", { name: helper.name ?? helper.phone })}>
                <MessageCircle aria-hidden />
              </a>
            </Button>
            <Button asChild size="icon" className="bg-white text-primary hover:bg-white/80">
              <a href={`tel:${helper.phone}`} aria-label={t("wedding.call", { name: helper.name ?? helper.phone })}>
                <Phone aria-hidden />
              </a>
            </Button>
          </div>
        )}

        {canEdit(wedding.myRole) && (
          <Button asChild size="lg" className="w-full">
            <Link href={`${base}/sozlamalar`}>
              <Pencil aria-hidden />
              {t("wedding.edit")}
            </Link>
          </Button>
        )}
      </div>
    </div>
  );
}
