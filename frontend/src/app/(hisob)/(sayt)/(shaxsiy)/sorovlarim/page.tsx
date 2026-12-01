"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { Send } from "lucide-react";
import { EmptyState } from "@/components/app/empty-state";
import { PageHeader } from "@/components/app/page-header";
import { Panel } from "@/components/app/panel";
import { ErrorScreen, LoadingScreen } from "@/components/app/status-screen";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useMyInquiries } from "@/lib/api/market";
import { formatDate } from "@/lib/format";
import { useErrorText } from "@/lib/use-error-text";
import type { Locale } from "@/i18n/config";

export default function MyInquiriesPage() {
  const t = useTranslations("personal");
  const locale = useLocale() as Locale;
  const errorText = useErrorText();
  const [page, setPage] = useState(1);
  const inquiries = useMyInquiries(page);
  if (inquiries.isError && !inquiries.data) return <ErrorScreen message={errorText(inquiries.error)} onRetry={() => inquiries.refetch()} />;
  if (!inquiries.data) return <LoadingScreen />;
  const pages = Math.max(1, Math.ceil(inquiries.data.total / 20));
  return (
    <>
      <PageHeader title={t("inqTitle")} hint={t("inqHint")} />
      <Panel>
        {inquiries.data.items.length === 0 ? (
          <EmptyState
            icon={Send}
            title={t("inqEmptyTitle")}
            text={t("inqEmptyText")}
            action={
              <Button asChild size="lg">
                <Link href="/katalog">{t("toCatalog")}</Link>
              </Button>
            }
          />
        ) : (
          <ul className="divide-y">
            {inquiries.data.items.map((i) => (
              <li key={i.id} className="space-y-1 px-5 py-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  {i.vendor ? (
                    <Link href={`/katalog/${i.vendor.slug}`} className="text-lg font-semibold underline-offset-4 hover:underline">
                      {i.vendor.name}
                    </Link>
                  ) : null}
                  <Badge variant={i.status === "won" ? "default" : "secondary"}>{t(`inqStatus.${i.status}`)}</Badge>
                </div>
                <p className="text-sm text-muted-foreground">
                  {[i.eventDate && t("inqDate", { date: formatDate(i.eventDate, locale) }), i.guestCount && t("inqGuests", { count: i.guestCount }), t("inqSent", { date: formatDate(i.createdAt.slice(0, 10), locale) })]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                {i.message && <p className="whitespace-pre-line">{i.message}</p>}
              </li>
            ))}
          </ul>
        )}
        {pages > 1 && (
          <div className="flex items-center justify-between border-t px-5 py-3">
            <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
              {t("prev")}
            </Button>
            <span className="text-sm text-muted-foreground">
              {page} / {pages}
            </span>
            <Button variant="secondary" size="sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>
              {t("next")}
            </Button>
          </div>
        )}
      </Panel>
    </>
  );
}
