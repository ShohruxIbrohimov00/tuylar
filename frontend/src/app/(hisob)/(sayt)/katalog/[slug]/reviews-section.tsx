"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { Star } from "lucide-react";
import { Stars } from "@/components/market/stars";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useSession } from "@/lib/api/hooks";
import { useCreateReview, useMyReview, useReviews } from "@/lib/api/market";
import { formatDate } from "@/lib/format";
import { useErrorText } from "@/lib/use-error-text";
import { cn } from "@/lib/utils";
import type { Locale } from "@/i18n/config";

export function ReviewsSection({ slug, ratingAvg, ratingCount }: { slug: string; ratingAvg: number; ratingCount: number }) {
  const t = useTranslations("vendor");
  const locale = useLocale() as Locale;
  const [page, setPage] = useState(1);
  const reviews = useReviews(slug, page);
  const pages = reviews.data ? Math.max(1, Math.ceil(reviews.data.total / 10)) : 1;

  return (
    <section aria-labelledby="reviews-title" className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="reviews-title" className="text-2xl font-semibold">
          {t("reviews")}
        </h2>
        {ratingCount > 0 && (
          <span className="flex items-center gap-2 text-muted-foreground">
            <Stars value={ratingAvg} label={`${ratingAvg}`} />
            {ratingAvg} ({ratingCount})
          </span>
        )}
      </div>
      {reviews.data && reviews.data.items.length === 0 && <p>{t("reviewsNone")}</p>}
      <ul className="space-y-3">
        {reviews.data?.items.map((r) => (
          <li key={r.id} className="space-y-2 rounded-3xl bg-card p-4 shadow-soft">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="font-semibold">{r.authorName}</span>
              <Stars value={r.rating} label={t("star", { n: r.rating })} />
              {r.weddingDate && <span className="text-sm text-muted-foreground">{t("reviewAt", { date: formatDate(r.weddingDate, locale) })}</span>}
            </div>
            {r.text && <p className="whitespace-pre-line">{r.text}</p>}
            {r.vendorReply && (
              <div className="rounded-2xl bg-secondary/60 p-3">
                <p className="text-sm font-semibold">{t("reply")}</p>
                <p className="whitespace-pre-line">{r.vendorReply}</p>
              </div>
            )}
          </li>
        ))}
      </ul>
      {pages > 1 && (
        <div className="flex items-center justify-between">
          <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
            ←
          </Button>
          <span className="text-sm text-muted-foreground">
            {page} / {pages}
          </span>
          <Button variant="secondary" size="sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>
            →
          </Button>
        </div>
      )}
      <ReviewForm slug={slug} />
    </section>
  );
}

function ReviewForm({ slug }: { slug: string }) {
  const t = useTranslations("vendor");
  const session = useSession();
  const errorText = useErrorText();
  const mine = useMyReview(slug);
  const create = useCreateReview(slug);
  const [rating, setRating] = useState(0);
  const [text, setText] = useState("");
  const [date, setDate] = useState("");
  const [needRating, setNeedRating] = useState(false);

  if (session !== "authenticated") {
    return (
      <Button asChild variant="secondary">
        <Link href={`/kirish?next=${encodeURIComponent(`/katalog/${slug}`)}`}>{t("reviewLogin")}</Link>
      </Button>
    );
  }
  if (mine.data) {
    return (
      <div className="space-y-1 rounded-3xl bg-secondary/60 p-4">
        <p className="font-semibold">
          {t("yourReview")}: {t(mine.data.status === "published" ? "statusPublished" : mine.data.status === "rejected" ? "statusRejected" : "statusPending")}
        </p>
        <Stars value={mine.data.rating} label={t("star", { n: mine.data.rating })} />
        {create.isSuccess && <p role="status" className="font-semibold text-success">{t("reviewSent")}</p>}
      </div>
    );
  }
  if (mine.isLoading) return null;

  return (
    <form
      noValidate
      className="space-y-4 rounded-3xl bg-card p-4 shadow-soft"
      onSubmit={(e) => {
        e.preventDefault();
        if (!rating) {
          setNeedRating(true);
          return;
        }
        create.mutate({ rating, text: text.trim() || null, weddingDate: date || null });
      }}
    >
      <h3 className="text-xl font-semibold">{t("writeReview")}</h3>
      <FieldGroup className="gap-4">
        <fieldset>
          <legend className="mb-1 text-base font-semibold">{t("yourRating")}</legend>
          <div className="flex gap-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                aria-label={t("star", { n })}
                aria-pressed={rating === n}
                onClick={() => {
                  setRating(n);
                  setNeedRating(false);
                }}
                className="rounded-full p-1 outline-none focus-visible:ring-4 focus-visible:ring-ring/40"
              >
                <Star aria-hidden className={cn("size-8", rating >= n ? "fill-warning text-warning" : "text-muted-foreground/40")} />
              </button>
            ))}
          </div>
          {needRating && <p className="text-sm font-semibold text-destructive">{t("needRating")}</p>}
        </fieldset>
        <Field>
          <FieldLabel htmlFor="rv-text" className="text-base">
            {t("reviewText")}
          </FieldLabel>
          <textarea
            id="rv-text"
            rows={4}
            maxLength={2000}
            value={text}
            placeholder={t("reviewTextPh")}
            onChange={(e) => setText(e.target.value)}
            className="w-full rounded-3xl border border-input bg-background px-4 py-3 text-base outline-none focus-visible:ring-4 focus-visible:ring-ring/30"
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="rv-date" className="text-base">
            {t("reviewDate")}
          </FieldLabel>
          <Input id="rv-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="h-12 sm:w-56" />
        </Field>
        {create.isError && (
          <p role="alert" className="font-semibold text-destructive">
            {errorText(create.error)}
          </p>
        )}
        <Button type="submit" size="lg" disabled={create.isPending}>
          {t("reviewSend")}
        </Button>
      </FieldGroup>
    </form>
  );
}
