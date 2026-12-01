"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { ChevronRight, CircleUserRound, Heart, Plus } from "lucide-react";
import { EmptyState } from "@/components/app/empty-state";
import { PageHeader } from "@/components/app/page-header";
import { Panel } from "@/components/app/panel";
import { ErrorScreen, LoadingScreen } from "@/components/app/status-screen";
import { Logo } from "@/components/brand/logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { coupleName, useWeddings } from "@/lib/api/weddings";
import { formatDate } from "@/lib/format";
import { useErrorText } from "@/lib/use-error-text";

export function WeddingList() {
  const t = useTranslations();
  const locale = useLocale();
  const weddings = useWeddings();
  const errorText = useErrorText();

  if (weddings.isError) return <ErrorScreen message={errorText(weddings.error)} onRetry={() => weddings.refetch()} />;
  if (!weddings.data) return <LoadingScreen />;

  const createButton = (
    <Button asChild size="lg">
      <Link href="/toylar/yangi">
        <Plus aria-hidden />
        {t("weddings.create")}
      </Link>
    </Button>
  );

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-5 px-4 py-6">
      <div className="flex items-center justify-between">
        <Logo />
        <Button asChild variant="outline" size="icon">
          <Link href="/profil" aria-label={t("nav.profile")}>
            <CircleUserRound aria-hidden />
          </Link>
        </Button>
      </div>
      <PageHeader title={t("weddings.title")} action={weddings.data.length > 0 ? createButton : undefined} />
      {weddings.data.length === 0 ? (
        <Panel>
          <EmptyState
            icon={Heart}
            title={t("weddings.emptyTitle")}
            text={t("weddings.emptyText")}
            action={createButton}
          />
        </Panel>
      ) : (
        <ul className="space-y-3">
          {weddings.data.map((w) => (
            <li key={w.id}>
              <Link href={`/toylar/${w.id}`} className="flex items-center gap-4 rounded-3xl bg-card p-4 shadow-soft">
                <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
                  <Heart aria-hidden className="size-6" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-lg font-semibold break-words">{coupleName(w)}</span>
                  <span className="block text-muted-foreground">
                    {w.eventDate ? formatDate(w.eventDate, locale) : t("dashboard.noDate")}
                  </span>
                  <Badge className="mt-1 h-auto bg-secondary py-0.5 text-foreground">{t(`roles.${w.myRole}`)}</Badge>
                </span>
                <ChevronRight aria-hidden className="size-6 shrink-0 text-muted-foreground" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
