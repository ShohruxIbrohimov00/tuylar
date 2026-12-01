"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { Panel } from "@/components/app/panel";
import { Stars } from "@/components/market/stars";
import { Button } from "@/components/ui/button";
import { useAdminReviews, useReviewAction } from "@/lib/api/admin";
import { useErrorText } from "@/lib/use-error-text";

export function ReviewsTab() {
  const t = useTranslations("admin.reviews");
  const tv = useTranslations("vendor");
  const errorText = useErrorText();
  const [page, setPage] = useState(1);
  const reviews = useAdminReviews("pending", page, true);
  const act = useReviewAction();
  const pages = reviews.data ? Math.max(1, Math.ceil(reviews.data.total / 20)) : 1;
  return (
    <div className="mt-3">
      <Panel>
        {reviews.data && reviews.data.items.length === 0 && <p className="p-5">{t("empty")}</p>}
        <ul className="divide-y">
          {reviews.data?.items.map((r) => (
            <li key={r.id} className="space-y-2 px-5 py-4">
              <p className="text-sm text-muted-foreground">{t("about", { vendor: r.vendorName })}</p>
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-semibold">{r.authorName}</span>
                <Stars value={r.rating} label={tv("star", { n: r.rating })} />
              </div>
              {r.text && <p className="whitespace-pre-line">{r.text}</p>}
              <div className="flex gap-2">
                <Button size="sm" disabled={act.isPending} onClick={() => act.mutate({ id: r.id, approve: true })}>{t("approve")}</Button>
                <Button size="sm" variant="secondary" disabled={act.isPending} onClick={() => act.mutate({ id: r.id, approve: false })}>{t("reject")}</Button>
              </div>
            </li>
          ))}
        </ul>
        {act.isError && <p role="alert" className="px-5 pb-4 font-semibold text-destructive">{errorText(act.error)}</p>}
        {pages > 1 && (
          <div className="flex items-center justify-between border-t px-5 py-3">
            <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>←</Button>
            <span className="text-sm text-muted-foreground">{page} / {pages}</span>
            <Button variant="secondary" size="sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>→</Button>
          </div>
        )}
      </Panel>
    </div>
  );
}
