"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { Panel } from "@/components/app/panel";
import { Stars } from "@/components/market/stars";
import { Button } from "@/components/ui/button";
import { useReplyReview, useVendorReviews } from "@/lib/api/business";
import { formatDate } from "@/lib/format";
import { useErrorText } from "@/lib/use-error-text";
import type { Locale } from "@/i18n/config";

export function ReviewsTab({ pending }: { pending: number }) {
  const t = useTranslations("biz.r");
  const tv = useTranslations("vendor");
  const locale = useLocale() as Locale;
  const [page, setPage] = useState(1);
  const reviews = useVendorReviews(page, true);
  const pages = reviews.data ? Math.max(1, Math.ceil(reviews.data.total / 10)) : 1;
  return (
    <div className="mt-3">
      <Panel title={t("title")}>
        {pending > 0 && <p className="px-5 pb-2 text-muted-foreground">{t("pending", { count: pending })}</p>}
        {reviews.data && reviews.data.items.length === 0 && <p className="px-5 pb-5">{t("empty")}</p>}
        <ul className="divide-y">
          {reviews.data?.items.map((r) => (
            <li key={r.id} className="space-y-2 px-5 py-4">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="font-semibold">{r.authorName}</span>
                <Stars value={r.rating} label={tv("star", { n: r.rating })} />
                <span className="text-sm text-muted-foreground">{formatDate(r.createdAt.slice(0, 10), locale)}</span>
              </div>
              {r.text && <p className="whitespace-pre-line">{r.text}</p>}
              {r.vendorReply ? (
                <div className="rounded-2xl bg-secondary/60 p-3">
                  <p className="text-sm font-semibold">{t("yourReply")}</p>
                  <p className="whitespace-pre-line">{r.vendorReply}</p>
                </div>
              ) : (
                <ReplyForm id={r.id} />
              )}
            </li>
          ))}
        </ul>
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

function ReplyForm({ id }: { id: string }) {
  const t = useTranslations("biz.r");
  const errorText = useErrorText();
  const reply = useReplyReview();
  const [text, setText] = useState("");
  return (
    <form
      noValidate
      className="space-y-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (text.trim()) reply.mutate({ id, text: text.trim() });
      }}
    >
      <textarea
        aria-label={t("reply")}
        rows={2}
        maxLength={1000}
        value={text}
        placeholder={t("replyPh")}
        onChange={(e) => setText(e.target.value)}
        className="w-full rounded-3xl border border-input bg-background px-4 py-3 text-base outline-none focus-visible:ring-4 focus-visible:ring-ring/30"
      />
      {reply.isError && <p role="alert" className="font-semibold text-destructive">{errorText(reply.error)}</p>}
      <Button type="submit" variant="secondary" size="sm" disabled={reply.isPending || !text.trim()}>{t("send")}</Button>
    </form>
  );
}
