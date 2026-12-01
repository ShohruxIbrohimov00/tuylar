"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { CalendarDays, CircleAlert, CircleCheckBig, Heart, Settings, UserCheck, Wallet } from "lucide-react";
import { MoneyBar } from "@/components/app/money-bar";
import { Panel } from "@/components/app/panel";
import { StatCard } from "@/components/app/stat-card";
import { Cover } from "@/components/art/cover";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { useDaysText } from "@/components/wedding/days-text";
import { useMe } from "@/lib/api/hooks";
import { canEdit, coupleName, useDashboard } from "@/lib/api/weddings";
import { formatDayMonth, formatSom, formatSomShort, formatTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { UpcomingTasks } from "./upcoming-tasks";

export default function WeddingHomePage() {
  const { weddingId } = useParams<{ weddingId: string }>();
  const base = `/toylar/${weddingId}`;
  const t = useTranslations();
  const locale = useLocale();
  const me = useMe();
  const { data } = useDashboard(weddingId);
  const daysText = useDaysText();

  // Yuklanish va xato holatlarini qobiq (WeddingShell) koʻrsatadi
  if (!data) return null;
  const { wedding, daysLeft, budget, tasks, guests } = data;
  const editable = canEdit(wedding.myRole);

  const shortcuts = [
    { label: t("nav.wedding"), icon: Heart, href: `${base}/toy` },
    { label: t("nav.settings"), icon: Settings, href: `${base}/sozlamalar` },
  ];

  const guestBoxes = [
    { value: guests.attendingPeople, label: t("dashboard.attending"), tone: "bg-success-soft text-success" },
    { value: guests.noResponse, label: t("dashboard.noResponse"), tone: "bg-secondary" },
    { value: guests.declined, label: t("dashboard.declined"), tone: "bg-destructive-soft text-destructive" },
  ];

  return (
    <>
      {/* Telefondagi salomlashish qatori; katta ekranda yuqori panel bor */}
      <div className="flex items-center gap-3 pt-3 md:hidden">
        <Link href="/profil" aria-label={t("nav.profile")} className="rounded-full">
          <Avatar className="size-14">
            <AvatarFallback className="bg-primary-soft text-xl font-bold text-primary-ink">
              {me.data?.name?.slice(0, 1)}
            </AvatarFallback>
          </Avatar>
        </Link>
        <div className="min-w-0 flex-1">
          {/* Uzun ism kesilmaydi, keyingi qatorga oʻtadi */}
          <h1 className="text-2xl leading-tight font-semibold break-words">
            {t("dashboard.greeting", { name: me.data?.name ?? "" })}
          </h1>
          <p className="text-muted-foreground">{daysText(daysLeft)}</p>
        </div>
      </div>

      <nav aria-label={t("nav.home")} className="flex gap-6 md:hidden">
        {shortcuts.map(({ label, icon: Icon, href }, i) => (
          <Link key={href} href={href} className="flex flex-col items-center gap-1.5">
            <span
              className={cn(
                "flex size-14 items-center justify-center rounded-full",
                i === 0 ? "bg-primary text-white shadow-nav" : "bg-card text-muted-foreground shadow-soft",
              )}
            >
              <Icon aria-hidden className="size-6" />
            </span>
            <span className={cn("text-sm font-medium", i === 0 ? "text-primary-ink" : "text-muted-foreground")}>
              {label}
            </span>
          </Link>
        ))}
      </nav>

      {/* Planshet va kompyuter: koʻrsatkichlar qatori */}
      <div className="hidden gap-4 md:grid md:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={CalendarDays} label={t("dashboard.statDays")} value={daysText(daysLeft, "statDaysValue")} />
        <StatCard
          icon={Wallet}
          label={t("dashboard.statPaid")}
          value={formatSomShort(budget.paidTotal, locale)}
          tone="green"
        />
        <StatCard
          icon={UserCheck}
          label={t("dashboard.statAttending")}
          value={t("dashboard.statAttendingValue", { count: guests.attendingPeople })}
          tone="green"
        />
        <StatCard icon={CircleCheckBig} label={t("dashboard.statTasks")} value={`${tasks.done} / ${tasks.total}`} />
      </div>

      <div className="grid gap-5 xl:grid-cols-[3fr_2fr] xl:items-start">
        <div className="flex min-w-0 flex-col gap-5">
          <section aria-labelledby="wedding-heading">
            <div className="flex items-center justify-between">
              <h2 id="wedding-heading" className="text-xl font-semibold">
                {t("dashboard.yourWedding")}
              </h2>
              <Button asChild variant="link" size="sm" className="px-0 text-primary-ink">
                <Link href={`${base}/toy`}>{t("dashboard.details")}</Link>
              </Button>
            </div>
            <Link href={`${base}/toy`} className="group mt-1 block">
              <div className="relative">
                <Cover className="aspect-16/10 rounded-3xl" />
                <span className="absolute top-3 right-3 rounded-full bg-white px-4 py-2 font-bold shadow-soft">
                  {daysText(daysLeft, "daysLeftShort")}
                </span>
              </div>
              <div className="mt-3 flex flex-wrap items-start justify-between gap-x-4">
                <div className="min-w-0">
                  <p className="text-lg font-semibold break-words group-hover:text-primary-ink">
                    {coupleName(wedding)}
                  </p>
                  <p className="break-words text-muted-foreground">{wedding.venueName ?? t("dashboard.noVenue")}</p>
                </div>
                {wedding.eventDate && (
                  <p className="text-right">
                    <span className="text-xl font-bold">{formatDayMonth(wedding.eventDate, locale)}</span>
                    {wedding.eventTime && (
                      <span className="text-muted-foreground"> / {formatTime(wedding.eventTime)}</span>
                    )}
                  </p>
                )}
              </div>
            </Link>
            {daysLeft === null && editable && (
              <Button asChild variant="outline" className="mt-3 w-full">
                <Link href={`${base}/sozlamalar`}>
                  <CalendarDays aria-hidden />
                  {t("dashboard.setDate")}
                </Link>
              </Button>
            )}
          </section>

          <UpcomingTasks weddingId={weddingId} tasks={tasks} editable={editable} />
        </div>

        <div className="flex min-w-0 flex-col gap-5">
          <Panel title={t("dashboard.money")}>
            <div className="space-y-3 px-5 pb-5">
              <p>
                <span className="text-3xl font-bold">{formatSomShort(budget.paidTotal, locale)}</span>
                <span className="text-muted-foreground"> {t("dashboard.paid")}</span>
              </p>
              {budget.expectedTotal > 0 ? (
                <MoneyBar value={budget.paidTotal} total={budget.expectedTotal} label={t("dashboard.paidPart")} />
              ) : (
                <p className="text-muted-foreground">{t("dashboard.noExpenses")}</p>
              )}
              <dl className="space-y-1.5">
                {[
                  [t("dashboard.expected"), formatSom(budget.expectedTotal, locale)],
                  [t("dashboard.remaining"), formatSom(budget.remainingToPay, locale)],
                  [
                    t("dashboard.budget"),
                    budget.budgetTotal === null ? t("dashboard.noBudget") : formatSom(budget.budgetTotal, locale),
                  ],
                ].map(([label, value]) => (
                  <div key={label} className="flex flex-wrap justify-between gap-x-3">
                    <dt className="text-muted-foreground">{label}</dt>
                    <dd className="font-bold tabular-nums">{value}</dd>
                  </div>
                ))}
              </dl>
              {budget.isOverBudget && (
                <p className="flex items-center gap-2 rounded-2xl bg-destructive-soft px-4 py-3 font-semibold text-destructive">
                  <CircleAlert aria-hidden className="size-5 shrink-0" />
                  {t("dashboard.overBudget")}
                </p>
              )}
            </div>
          </Panel>

          <Panel title={t("dashboard.guests")}>
            {guests.totalGuests === 0 ? (
              <p className="px-5 pb-5 text-muted-foreground">{t("dashboard.noGuests")}</p>
            ) : (
              <dl className="grid grid-cols-3 gap-2 px-5 pb-5 text-center">
                {guestBoxes.map((box) => (
                  <div key={box.label} className={cn("flex flex-col-reverse rounded-2xl px-2 py-3", box.tone)}>
                    <dt className="text-sm font-semibold">{box.label}</dt>
                    <dd className="text-3xl font-bold">{box.value}</dd>
                  </div>
                ))}
              </dl>
            )}
          </Panel>
        </div>
      </div>
    </>
  );
}
