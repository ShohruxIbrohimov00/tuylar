"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { Phone } from "lucide-react";
import { Panel } from "@/components/app/panel";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useSetInquiryStatus, useVendorInquiries } from "@/lib/api/business";
import type { Schemas } from "@/lib/api/client";
import { formatDate } from "@/lib/format";
import { useErrorText } from "@/lib/use-error-text";
import type { Locale } from "@/i18n/config";

type Status = Schemas["InquiryStatus"];
const STATUSES: Status[] = ["new", "viewed", "replied", "won", "lost"];

export function InquiriesTab() {
  const t = useTranslations("biz.i");
  const tv = useTranslations("vendor.channel");
  const locale = useLocale() as Locale;
  const errorText = useErrorText();
  const [status, setStatus] = useState<Status | null>(null);
  const [page, setPage] = useState(1);
  const inquiries = useVendorInquiries(status, page, true);
  const change = useSetInquiryStatus();
  const pages = inquiries.data ? Math.max(1, Math.ceil(inquiries.data.total / 20)) : 1;

  return (
    <div className="mt-3">
      <Panel title={t("title")}>
        <div role="group" aria-label={t("title")} className="flex gap-2 overflow-x-auto px-5 py-3">
          {[null, ...STATUSES].map((s) => (
            <Button key={s ?? "all"} size="sm" variant={status === s ? "default" : "secondary"} aria-pressed={status === s} onClick={() => { setStatus(s); setPage(1); }} className="shrink-0">
              {s ? t(`status.${s}`) : t("all")}
            </Button>
          ))}
        </div>
        {inquiries.data && inquiries.data.items.length === 0 && <p className="px-5 pb-5">{t("empty")}</p>}
        <ul className="divide-y">
          {inquiries.data?.items.map((i) => (
            <li key={i.id} className="space-y-2 px-5 py-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-lg font-semibold">{i.name}</p>
                <Select value={i.status} onValueChange={(v) => change.mutate({ id: i.id, status: v as Status })}>
                  <SelectTrigger aria-label={t("changeStatus", { name: i.name })} className="h-11! w-48 rounded-full bg-card px-4 text-base">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>{STATUSES.map((s) => (<SelectItem key={s} value={s}>{t(`status.${s}`)}</SelectItem>))}</SelectContent>
                </Select>
              </div>
              <p className="text-sm text-muted-foreground">
                {[i.eventDate && t("date", { date: formatDate(i.eventDate, locale) }), i.guestCount && t("guests", { count: i.guestCount }), t("via", { channel: tv(i.contactChannel) }), t("at", { date: formatDate(i.createdAt.slice(0, 10), locale) })].filter(Boolean).join(" · ")}
              </p>
              {i.message && <p className="whitespace-pre-line">{i.message}</p>}
              <Button asChild variant="secondary" size="sm">
                <a href={`tel:${i.phone}`}>
                  <Phone aria-hidden />
                  {i.phone}
                </a>
              </Button>
            </li>
          ))}
        </ul>
        {change.isError && <p role="alert" className="px-5 pb-4 font-semibold text-destructive">{errorText(change.error)}</p>}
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
