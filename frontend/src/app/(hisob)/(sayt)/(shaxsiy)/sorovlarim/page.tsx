"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { MessagesSquare } from "lucide-react";
import { EmptyState } from "@/components/app/empty-state";
import { PageHeader } from "@/components/app/page-header";
import { Panel } from "@/components/app/panel";
import { ErrorScreen, LoadingScreen } from "@/components/app/status-screen";
import { DealRow } from "@/components/deals/deal-row";
import { Button } from "@/components/ui/button";
import { useMyInquiries } from "@/lib/api/market";
import { useErrorText } from "@/lib/use-error-text";

/** Mijozning kelishuvlari: har bir mutaxassis bilan yozishma, takliflar va bronlar. */
export default function MyDealsPage() {
  const t = useTranslations("deal");
  const errorText = useErrorText();
  const [page, setPage] = useState(1);
  const deals = useMyInquiries(page);
  if (deals.isError && !deals.data) return <ErrorScreen message={errorText(deals.error)} onRetry={() => deals.refetch()} />;
  if (!deals.data) return <LoadingScreen />;
  const pages = Math.max(1, Math.ceil(deals.data.total / 20));
  return (
    <>
      <PageHeader title={t("listTitle")} hint={t("listHint")} />
      <Panel>
        {deals.data.items.length === 0 ? (
          <div className="pb-6">
            <EmptyState icon={MessagesSquare} title={t("emptyTitle")} text={t("emptyText")} />
            <div className="flex justify-center">
              <Button asChild>
                <Link href="/katalog">{t("toCatalog")}</Link>
              </Button>
            </div>
          </div>
        ) : (
          <ul className="divide-y">
            {deals.data.items.map((i) => (
              <DealRow key={i.id} item={i} side="client" />
            ))}
          </ul>
        )}
        {pages > 1 && (
          <div className="flex items-center justify-between border-t px-5 py-3">
            <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>←</Button>
            <span className="text-sm text-muted-foreground">{page} / {pages}</span>
            <Button variant="secondary" size="sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>→</Button>
          </div>
        )}
      </Panel>
    </>
  );
}
