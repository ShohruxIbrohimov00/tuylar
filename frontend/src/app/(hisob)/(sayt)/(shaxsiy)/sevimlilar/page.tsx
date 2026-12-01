"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Heart } from "lucide-react";
import { EmptyState } from "@/components/app/empty-state";
import { PageHeader } from "@/components/app/page-header";
import { Panel } from "@/components/app/panel";
import { ErrorScreen, LoadingScreen } from "@/components/app/status-screen";
import { VendorCard } from "@/components/market/vendor-card";
import { Button } from "@/components/ui/button";
import { useFavorites } from "@/lib/api/market";
import { useErrorText } from "@/lib/use-error-text";

export default function FavoritesPage() {
  const t = useTranslations("personal");
  const errorText = useErrorText();
  const [page, setPage] = useState(1);
  const favorites = useFavorites(page);
  if (favorites.isError && !favorites.data) return <ErrorScreen message={errorText(favorites.error)} onRetry={() => favorites.refetch()} />;
  if (!favorites.data) return <LoadingScreen />;
  const pages = Math.max(1, Math.ceil(favorites.data.total / 12));
  return (
    <>
      <PageHeader title={t("favTitle")} hint={t("favHint")} />
      {favorites.data.items.length === 0 ? (
        <Panel>
          <EmptyState
            icon={Heart}
            title={t("favEmptyTitle")}
            text={t("favEmptyText")}
            action={
              <Button asChild size="lg">
                <Link href="/katalog">{t("toCatalog")}</Link>
              </Button>
            }
          />
        </Panel>
      ) : (
        <>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {favorites.data.items.map((v) => (
              <li key={v.id}>
                <VendorCard vendor={v} />
              </li>
            ))}
          </ul>
          {pages > 1 && (
            <div className="flex items-center justify-between">
              <Button variant="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                {t("prev")}
              </Button>
              <span className="text-sm text-muted-foreground">
                {page} / {pages}
              </span>
              <Button variant="secondary" disabled={page >= pages} onClick={() => setPage(page + 1)}>
                {t("next")}
              </Button>
            </div>
          )}
        </>
      )}
    </>
  );
}
